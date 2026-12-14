import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { TooltipProvider } from '@/components/ui/tooltip'
import { type Task } from '../data/schema'
import { TasksProvider } from './tasks-provider'
import { TasksTable } from './tasks-table'

const REF_DATE = new Date(2026, 11, 11, 12, 0, 0) // 2026-12-11

const SAMPLE_TASKS: Task[] = [
  {
    id: 'task-today',
    shortCode: 'PLN-201',
    title: '[TESTE TÉCNICO] Check do dashboard',
    bucketId: 'b-ti',
    bucketName: 'TI & Sistemas',
    status: 'in_progress',
    percentComplete: 50,
    priority: 'important',
    dueDateTime: '2026-12-11T00:00:00Z',
    completedDateTime: null,
    createdDateTime: '2026-12-08T10:00:00Z',
    assignees: ['Victor Mendes'],
    labels: ['Automação'],
  },
  {
    id: 'task-overdue',
    shortCode: 'PLN-202',
    title: 'Demanda atrasada de ontem',
    bucketId: 'b-fin',
    bucketName: 'Financeiro',
    status: 'not_started',
    percentComplete: 0,
    priority: 'urgent',
    dueDateTime: '2026-12-10T00:00:00Z',
    completedDateTime: null,
    createdDateTime: '2026-12-05T10:00:00Z',
    assignees: ['Carlos Eduardo'],
    labels: [],
  },
  {
    id: 'task-tomorrow',
    shortCode: 'PLN-203',
    title: 'Demanda para amanhã',
    bucketId: 'b-op',
    bucketName: 'Operações',
    status: 'not_started',
    percentComplete: 0,
    priority: 'medium',
    dueDateTime: '2026-12-12T00:00:00Z',
    completedDateTime: null,
    createdDateTime: '2026-12-09T10:00:00Z',
    assignees: [],
    labels: [],
  },
  {
    id: 'task-no-due',
    shortCode: 'PLN-204',
    title: 'Demanda sem vencimento definido',
    bucketId: 'b-op',
    bucketName: 'Operações',
    status: 'not_started',
    percentComplete: 0,
    priority: 'low',
    dueDateTime: null,
    completedDateTime: null,
    createdDateTime: '2026-12-07T10:00:00Z',
    assignees: [],
    labels: [],
  },
]

function Harness({
  onRequestComplete,
}: {
  onRequestComplete: (task: Task) => Promise<Task>
}) {
  const [tasks, setTasks] = useState<Task[]>(SAMPLE_TASKS)
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set())
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleComplete = (task: Task) => {
    setErrorMsg(null)
    setPendingIds((prev) => new Set(prev).add(task.id))
    onRequestComplete(task)
      .then((confirmed) => {
        setTasks((prev) =>
          prev.map((item) => (item.id === confirmed.id ? confirmed : item))
        )
      })
      .catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'Erro ao concluir')
      })
      .finally(() => {
        setPendingIds((prev) => {
          const next = new Set(prev)
          next.delete(task.id)
          return next
        })
      })
  }

  return (
    <TooltipProvider>
      <TasksProvider
        pendingTaskIds={pendingIds}
        onCompleteTask={handleComplete}
      >
        {errorMsg && <div role='alert'>{errorMsg}</div>}
        <TasksTable
          data={tasks}
          useLocalStateOnly
          referenceDate={REF_DATE}
        />
      </TasksProvider>
    </TooltipProvider>
  )
}

describe('Demandas TasksTable', () => {
  it('selects Hoje by default, filters by another day, keeps Atrasadas accessible, and filters Sem prazo', async () => {
    const screen = await render(
      <Harness onRequestComplete={vi.fn()} />
    )

    // Hoje (2026-12-11) is selected by default
    const todayBtn = screen.container.querySelector(
      '[data-date-key="2026-12-11"]'
    ) as HTMLElement
    expect(todayBtn.getAttribute('aria-pressed')).toBe('true')

    // Shows today's task with UTC-safe date 11/12/2026
    await expect
      .element(screen.getByText('[TESTE TÉCNICO] Check do dashboard'))
      .toBeInTheDocument()
    await expect.element(screen.getByText('11/12/2026')).toBeInTheDocument()

    // Overdue remains accessible even while Hoje is selected
    await expect
      .element(screen.getByText(/1 demanda atrasada em aberto/i))
      .toBeInTheDocument()

    // Click tomorrow (2026-12-12) -> filters list to tomorrow
    const tomorrowBtn = screen.container.querySelector(
      '[data-date-key="2026-12-12"]'
    ) as HTMLElement
    await userEvent.click(tomorrowBtn)
    await expect
      .element(screen.getByText('Demanda para amanhã'))
      .toBeInTheDocument()
    await expect.element(screen.getByText('12/12/2026')).toBeInTheDocument()

    // Click "Sem prazo" -> filters to task without dueDateTime and displays "Sem prazo"
    await userEvent.click(screen.getByRole('button', { name: /Sem prazo/i }))
    await expect
      .element(screen.getByText('Demanda sem vencimento definido'))
      .toBeInTheDocument()
    await expect
      .element(screen.getByText('Sem vencimento'))
      .toBeInTheDocument()
  })

  it('keeps row checkbox separate from Concluir, disables button while requesting, and updates only after Planner confirmation', async () => {
    let resolveRequest!: (task: Task) => void
    const pendingPromise = new Promise<Task>((resolve) => {
      resolveRequest = resolve
    })
    const onRequestComplete = vi.fn(() => pendingPromise)

    const screen = await render(
      <Harness onRequestComplete={onRequestComplete} />
    )

    // Selecting row checkbox must NOT trigger completion
    const rowCheckbox = screen.getByRole('checkbox', {
      name: /Selecionar linha \[TESTE TÉCNICO\] Check do dashboard/i,
    })
    await userEvent.click(rowCheckbox)
    expect(onRequestComplete).not.toHaveBeenCalled()

    // Click Concluir action button
    const completeBtn = screen.getByRole('button', {
      name: /Concluir \[TESTE TÉCNICO\] Check do dashboard/i,
    })
    await userEvent.click(completeBtn)

    expect(onRequestComplete).toHaveBeenCalledOnce()
    // Button is disabled while request is in flight and card is still 50%
    await expect.element(completeBtn).toBeDisabled()
    await expect.element(screen.getByText('50%')).toBeInTheDocument()

    // Now Planner confirms completion
    resolveRequest({
      ...SAMPLE_TASKS[0],
      status: 'completed',
      percentComplete: 100,
      completedDateTime: '2026-12-11T15:00:00Z',
    })

    await expect.element(screen.getByText('100%')).toBeInTheDocument()
    await expect
      .element(screen.getByText('Concluída no prazo'))
      .toBeInTheDocument()
  })

  it('re-enables Concluir, keeps task open, and shows clear error message on failure', async () => {
    const onRequestComplete = vi.fn(() =>
      Promise.reject(new Error('Erro 502 no fluxo do Power Automate'))
    )

    const screen = await render(
      <Harness onRequestComplete={onRequestComplete} />
    )

    const completeBtn = screen.getByRole('button', {
      name: /Concluir \[TESTE TÉCNICO\] Check do dashboard/i,
    })
    await userEvent.click(completeBtn)

    await expect
      .element(screen.getByRole('alert'))
      .toHaveTextContent('Erro 502 no fluxo do Power Automate')

    // Button is re-enabled and task remains open at 50%
    await expect.element(completeBtn).toBeEnabled()
    await expect.element(screen.getByText('50%')).toBeInTheDocument()
  })
})
