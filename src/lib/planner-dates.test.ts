import { describe, expect, it } from 'vitest'
import {
  calculateSlaMetrics,
  filterTasksByAgenda,
  getOverdueTasks,
  getTaskSlaState,
} from '@/features/tasks/data/data'
import { type Task } from '@/features/tasks/data/schema'
import {
  formatPlannerDueDate,
  getPlannerDueDateKey,
  isCompletedOnTime,
} from './planner-dates'

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 't-1',
    shortCode: 'PLN-1',
    title: 'Demanda teste',
    bucketId: 'b-1',
    bucketName: 'Operações',
    status: 'not_started',
    percentComplete: 0,
    priority: 'medium',
    dueDateTime: null,
    completedDateTime: null,
    createdDateTime: '2026-12-01T12:00:00Z',
    assignees: [],
    labels: [],
    ...overrides,
  }
}

describe('planner-dates (UTC safety and SLA)', () => {
  it('keeps Planner midnight UTC due dates on the exact same calendar day', () => {
    expect(getPlannerDueDateKey('2026-12-11T00:00:00Z')).toBe('2026-12-11')
    expect(formatPlannerDueDate('2026-12-11T00:00:00Z')).toBe('11/12/2026')
  })

  it('displays "Sem prazo" when dueDateTime is null', () => {
    expect(getPlannerDueDateKey(null)).toBeNull()
    expect(formatPlannerDueDate(null)).toBe('Sem prazo')
  })

  it('classifies on-time vs late completed tasks using the card due date', () => {
    expect(
      isCompletedOnTime('2026-12-11T00:00:00Z', '2026-12-11T15:00:00Z')
    ).toBe(true)
    expect(
      isCompletedOnTime('2026-12-11T00:00:00Z', '2026-12-12T12:00:00Z')
    ).toBe(false)
    expect(isCompletedOnTime(null, '2026-12-11T15:00:00Z')).toBeNull()
  })

  it('calculates SLA percentage only among completed tasks with dueDateTime and groups completions by day', () => {
    const refDate = new Date(2026, 11, 11, 12, 0, 0) // 2026-12-11
    const sample: Task[] = [
      // Completed on time (has due date)
      makeTask({
        id: '1',
        status: 'completed',
        percentComplete: 100,
        dueDateTime: '2026-12-10T00:00:00Z',
        completedDateTime: '2026-12-10T15:00:00Z',
      }),
      // Completed late (has due date)
      makeTask({
        id: '2',
        status: 'completed',
        percentComplete: 100,
        dueDateTime: '2026-12-09T00:00:00Z',
        completedDateTime: '2026-12-10T16:00:00Z',
      }),
      // Completed WITHOUT due date -> excluded from SLA denominator
      makeTask({
        id: '3',
        status: 'completed',
        percentComplete: 100,
        dueDateTime: null,
        completedDateTime: '2026-12-11T14:00:00Z',
      }),
      // Overdue open task
      makeTask({
        id: '4',
        status: 'in_progress',
        percentComplete: 50,
        dueDateTime: '2026-12-08T00:00:00Z',
      }),
      // Due today open task
      makeTask({
        id: '5',
        status: 'not_started',
        percentComplete: 0,
        dueDateTime: '2026-12-11T00:00:00Z',
      }),
    ]

    expect(getTaskSlaState(sample[3], refDate)).toBe('overdue')
    expect(getTaskSlaState(sample[4], refDate)).toBe('due_today')

    const metrics = calculateSlaMetrics(sample, refDate)
    expect(metrics.completed).toBe(3)
    expect(metrics.completedWithDueDate).toBe(2)
    expect(metrics.completedOnTime).toBe(1)
    expect(metrics.completedLate).toBe(1)
    expect(metrics.slaRate).toBe(50)
    expect(metrics.overdue).toBe(1)
    expect(metrics.dueToday).toBe(1)
    expect(metrics.completionsByDay).toEqual([
      { date: '2026-12-10', total: 2, onTime: 1, late: 1, noDueDate: 0 },
      { date: '2026-12-11', total: 1, onTime: 0, late: 0, noDueDate: 1 },
    ])
  })

  it('filters by Hoje, specific day, overdue, and Sem prazo while keeping overdue accessible', () => {
    const refDate = new Date(2026, 11, 11, 12, 0, 0) // 2026-12-11
    const sample: Task[] = [
      makeTask({ id: 'today', dueDateTime: '2026-12-11T00:00:00Z' }),
      makeTask({ id: 'tomorrow', dueDateTime: '2026-12-12T00:00:00Z' }),
      makeTask({ id: 'overdue', dueDateTime: '2026-12-10T00:00:00Z' }),
      makeTask({ id: 'no-due', dueDateTime: null }),
      makeTask({
        id: 'done-yesterday',
        status: 'completed',
        percentComplete: 100,
        dueDateTime: '2026-12-10T00:00:00Z',
        completedDateTime: '2026-12-10T14:00:00Z',
      }),
    ]

    // Hoje (2026-12-11)
    expect(filterTasksByAgenda(sample, '2026-12-11', refDate).map((t) => t.id)).toEqual([
      'today',
    ])
    // Another day (2026-12-12)
    expect(filterTasksByAgenda(sample, '2026-12-12', refDate).map((t) => t.id)).toEqual([
      'tomorrow',
    ])
    // Overdue only returns open overdue tasks (never completed ones)
    expect(getOverdueTasks(sample, refDate).map((t) => t.id)).toEqual(['overdue'])
    expect(filterTasksByAgenda(sample, 'overdue', refDate).map((t) => t.id)).toEqual([
      'overdue',
    ])
    // Sem prazo
    expect(filterTasksByAgenda(sample, 'no_due_date', refDate).map((t) => t.id)).toEqual([
      'no-due',
    ])
  })
})
