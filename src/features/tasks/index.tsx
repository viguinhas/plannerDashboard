import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  AlertCircle,
  BarChart3,
  Info,
  RefreshCw,
  RotateCcw,
  Workflow,
  X,
} from 'lucide-react'
import {
  useCompletePlannerTask,
  usePlannerBoard,
  useResetDemoBoard,
} from '@/hooks/use-planner-data'
import { useAutomateConfigStore } from '@/stores/automate-config-store'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { TaskDetailSheet } from './components/task-detail-sheet'
import { TasksProvider } from './components/tasks-provider'
import { TasksTable } from './components/tasks-table'
import { type Task } from './data/schema'

export function Tasks() {
  const boardName = useAutomateConfigStore((s) => s.boardName)
  const { data, isLoading, isFetching, error, refetch } = usePlannerBoard()
  const completeMutation = useCompletePlannerTask()
  const resetDemo = useResetDemoBoard()

  const [pendingTaskIds, setPendingTaskIds] = useState<Set<string>>(
    () => new Set()
  )
  const [completeError, setCompleteError] = useState<{
    taskTitle: string
    message: string
  } | null>(null)

  const tasks = useMemo(() => data?.tasks ?? [], [data?.tasks])

  const handleCompleteTask = (task: Task) => {
    setCompleteError(null)
    setPendingTaskIds((prev) => new Set(prev).add(task.id))
    completeMutation.mutate(task, {
      onError: (err) => {
        setCompleteError({
          taskTitle: task.title,
          message:
            err instanceof Error
              ? err.message
              : 'Não foi possível confirmar a conclusão no Planner.',
        })
      },
      onSettled: () => {
        setPendingTaskIds((prev) => {
          const next = new Set(prev)
          next.delete(task.id)
          return next
        })
      },
    })
  }

  const syncedLabel = data?.syncedAt
    ? format(parseISO(data.syncedAt), 'HH:mm:ss', { locale: ptBR })
    : null

  const sourceLabel =
    data?.source === 'api'
      ? 'API Corporativa (Entra ID)'
      : data?.source === 'automate'
        ? 'Power Automate'
        : 'Modo Demonstração'

  return (
    <TasksProvider
      pendingTaskIds={pendingTaskIds}
      onCompleteTask={handleCompleteTask}
    >
      <Header fixed>
        <Search className='me-auto' />
        <div className='flex items-center gap-2'>
          <Link to='/settings'>
            <Badge
              variant={data?.source === 'demo' ? 'secondary' : 'default'}
              className='cursor-pointer gap-1.5 py-1'
            >
              <Workflow className='size-3.5' />
              {sourceLabel}
            </Badge>
          </Link>
          <ThemeSwitch />
          <ConfigDrawer />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-5'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>
              Demandas — {boardName}
            </h2>
            <p className='text-sm text-muted-foreground'>
              Painel operacional do Microsoft Planner da SEB
              {syncedLabel ? ` · Atualizado às ${syncedLabel}` : ''}
            </p>
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            {data?.source === 'demo' && (
              <Button
                variant='outline'
                size='sm'
                onClick={resetDemo}
                className='gap-1.5'
              >
                <RotateCcw className='size-3.5' />
                Resetar demo
              </Button>
            )}

            <Button
              variant='outline'
              size='sm'
              onClick={() => refetch()}
              disabled={isFetching}
              className='gap-1.5'
            >
              <RefreshCw
                className={isFetching ? 'size-3.5 animate-spin' : 'size-3.5'}
              />
              Sincronizar
            </Button>

            <Button size='sm' asChild className='gap-1.5'>
              <Link to='/'>
                <BarChart3 className='size-3.5' />
                Histórico & SLA
              </Link>
            </Button>
          </div>
        </div>

        {data?.source === 'demo' && (
          <Alert>
            <Info className='size-4' />
            <AlertTitle>Modo Demonstração ativo</AlertTitle>
            <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
              <span>
                Os cards exibidos são simulados no formato do Microsoft Planner
                (prazos em UTC). Conecte a API corporativa ou os fluxos
                autenticados do Power Automate em Configurações.
              </span>
              <Button variant='outline' size='sm' asChild>
                <Link to='/settings'>Configurar integração</Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertTitle>Erro ao ler demandas do Planner</AlertTitle>
            <AlertDescription className='flex flex-wrap items-center justify-between gap-2'>
              <span>
                {error instanceof Error
                  ? error.message
                  : 'Verifique a conexão com a API corporativa / Power Automate.'}
              </span>
              <Button variant='outline' size='sm' asChild>
                <Link to='/settings'>Ver integração</Link>
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {completeError && (
          <Alert variant='destructive'>
            <AlertCircle className='size-4' />
            <AlertTitle>
              Falha ao concluir &ldquo;{completeError.taskTitle}&rdquo;
            </AlertTitle>
            <AlertDescription className='flex items-center justify-between gap-2'>
              <span>
                {completeError.message} A demanda permanece em aberto até a
                confirmação do Planner.
              </span>
              <Button
                type='button'
                variant='ghost'
                size='icon'
                className='size-7 shrink-0'
                onClick={() => setCompleteError(null)}
                aria-label='Fechar aviso de erro'
              >
                <X className='size-4' />
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <TasksTable data={tasks} isLoading={isLoading} />
      </Main>

      <TaskDetailSheet tasks={tasks} />
    </TasksProvider>
  )
}
