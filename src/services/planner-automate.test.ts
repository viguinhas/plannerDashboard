import { afterEach, describe, expect, it, vi } from 'vitest'
import { type Task } from '@/features/tasks/data/schema'
import {
  completePlannerTask,
  normalizeAutomateBoardResponse,
  type PlannerServiceConfig,
} from './planner-automate'

const BASE_CONFIG: PlannerServiceConfig = {
  mode: 'api',
  apiBaseUrl: 'https://api-planner.seb.internal/api',
  listTasksUrl: '',
  listMethod: 'POST',
  completeTaskUrl: '',
  historyUrl: '',
  usePlainTextPost: false,
  simulateCompleteError: false,
}

const SAMPLE_TASK: Task = {
  id: 'task-tech-001',
  shortCode: 'PLN-001',
  title: '[TESTE TÉCNICO] Check do dashboard',
  bucketId: 'b-1',
  bucketName: 'TI & Sistemas',
  status: 'in_progress',
  percentComplete: 50,
  priority: 'important',
  dueDateTime: '2026-12-15T00:00:00Z',
  completedDateTime: null,
  createdDateTime: '2026-12-10T10:00:00Z',
  assignees: ['Victor Mendes'],
  labels: [],
}

describe('planner-automate service contracts', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('normalizes List tasks + List buckets payload including open and completed tasks', () => {
    const normalized = normalizeAutomateBoardResponse({
      buckets: [{ id: 'b-1', name: 'Secretaria' }],
      tasks: [
        {
          id: 't1',
          title: 'Card aberto',
          bucketId: 'b-1',
          percentComplete: 50,
          priority: 1,
          dueDateTime: '2026-12-11T00:00:00Z',
          completedDateTime: null,
        },
        {
          id: 't2',
          title: 'Card concluído sem prazo',
          bucketId: 'b-1',
          percentComplete: 100,
          priority: 9,
          dueDateTime: null,
          completedDateTime: '2026-12-11T15:00:00Z',
        },
      ],
    })

    expect(normalized).toHaveLength(2)
    expect(normalized[0]).toMatchObject({
      bucketName: 'Secretaria',
      status: 'in_progress',
      priority: 'urgent',
      dueDateTime: '2026-12-11T00:00:00Z',
    })
    expect(normalized[1]).toMatchObject({
      bucketName: 'Secretaria',
      status: 'completed',
      priority: 'low',
      dueDateTime: null,
    })
  })

  it('returns confirmed completed task on success', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            taskId: 'task-tech-001',
            status: 'completed',
            percentComplete: 100,
            completedDateTime: '2026-12-11T19:55:00Z',
          }),
      })
    )

    const result = await completePlannerTask(BASE_CONFIG, SAMPLE_TASK)
    expect(result.status).toBe('completed')
    expect(result.percentComplete).toBe(100)
    expect(result.completedDateTime).toBe('2026-12-11T19:55:00Z')
  })

  it('keeps task unchanged and throws clear error when endpoint fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        text: async () => 'Flow execution failed',
      })
    )

    await expect(completePlannerTask(BASE_CONFIG, SAMPLE_TASK)).rejects.toThrow(
      /HTTP 502/
    )
  })

  it('is idempotent if task is already at 100%', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)

    const alreadyDone: Task = {
      ...SAMPLE_TASK,
      status: 'completed',
      percentComplete: 100,
      completedDateTime: '2026-12-11T14:00:00Z',
    }
    const result = await completePlannerTask(BASE_CONFIG, alreadyDone)
    expect(result).toMatchObject({
      status: 'completed',
      percentComplete: 100,
      completedDateTime: '2026-12-11T14:00:00Z',
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
