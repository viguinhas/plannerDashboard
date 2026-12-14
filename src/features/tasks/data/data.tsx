import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
} from 'lucide-react'
import {
  getLocalDateKey,
  getPlannerDueDateKey,
  getTodayDateKey,
  isCompletedOnTime,
} from '@/lib/planner-dates'
import {
  type PlannerPriority,
  type PlannerStatus,
  type Task,
} from './schema'

export const statuses = [
  {
    label: 'Não iniciado',
    value: 'not_started' as const,
    icon: Circle,
  },
  {
    label: 'Em andamento',
    value: 'in_progress' as const,
    icon: Clock,
  },
  {
    label: 'Concluída',
    value: 'completed' as const,
    icon: CheckCircle2,
  },
]

export const priorities = [
  {
    label: 'Baixa',
    value: 'low' as const,
    icon: ArrowDown,
  },
  {
    label: 'Média',
    value: 'medium' as const,
    icon: ArrowRight,
  },
  {
    label: 'Importante',
    value: 'important' as const,
    icon: ArrowUp,
  },
  {
    label: 'Urgente',
    value: 'urgent' as const,
    icon: AlertCircle,
  },
]

export const priorityOrder: Record<PlannerPriority, number> = {
  urgent: 1,
  important: 2,
  medium: 3,
  low: 4,
}

export const statusOrder: Record<PlannerStatus, number> = {
  in_progress: 1,
  not_started: 2,
  completed: 3,
}

export type TaskSlaState =
  | 'on_time'
  | 'late'
  | 'overdue'
  | 'due_today'
  | 'upcoming'
  | 'no_due_date'

export function getTaskSlaState(
  task: Task,
  referenceDate = new Date()
): TaskSlaState {
  const dueKey = getPlannerDueDateKey(task.dueDateTime)
  if (!dueKey) {
    return 'no_due_date'
  }

  if (task.status === 'completed') {
    const onTime = isCompletedOnTime(task.dueDateTime, task.completedDateTime)
    return onTime === false ? 'late' : 'on_time'
  }

  const todayKey = getTodayDateKey(referenceDate)
  if (dueKey < todayKey) return 'overdue'
  if (dueKey === todayKey) return 'due_today'
  return 'upcoming'
}

export interface BucketSlaSummary {
  bucketName: string
  total: number
  open: number
  overdue: number
  completed: number
  completedOnTime: number
  completedLate: number
  slaRate: number | null
}

export interface DailyCompletionPoint {
  date: string
  total: number
  onTime: number
  late: number
  noDueDate: number
}

export interface BoardSlaMetrics {
  total: number
  open: number
  notStarted: number
  inProgress: number
  completed: number
  overdue: number
  dueToday: number
  noDueDate: number
  completedWithDueDate: number
  completedOnTime: number
  completedLate: number
  slaRate: number | null
  byBucket: BucketSlaSummary[]
  completionsByDay: DailyCompletionPoint[]
}

export type AgendaDateFilter = 'all' | 'overdue' | 'no_due_date' | string

export function getOverdueTasks(
  tasks: Task[],
  referenceDate = new Date()
): Task[] {
  const todayKey = getTodayDateKey(referenceDate)
  return tasks.filter((task) => {
    if (task.status === 'completed') return false
    const dueKey = getPlannerDueDateKey(task.dueDateTime)
    return dueKey !== null && dueKey < todayKey
  })
}

export function filterTasksByAgenda(
  tasks: Task[],
  agendaFilter: AgendaDateFilter,
  referenceDate = new Date()
): Task[] {
  if (agendaFilter === 'all') return tasks
  if (agendaFilter === 'no_due_date') {
    return tasks.filter((task) => !getPlannerDueDateKey(task.dueDateTime))
  }
  if (agendaFilter === 'overdue') {
    return getOverdueTasks(tasks, referenceDate)
  }
  return tasks.filter(
    (task) => getPlannerDueDateKey(task.dueDateTime) === agendaFilter
  )
}

export function calculateSlaMetrics(
  tasks: Task[],
  referenceDate = new Date()
): BoardSlaMetrics {
  let notStarted = 0
  let inProgress = 0
  let completed = 0
  let overdue = 0
  let dueToday = 0
  let noDueDate = 0
  let completedWithDueDate = 0
  let completedOnTime = 0
  let completedLate = 0

  const bucketMap = new Map<string, BucketSlaSummary>()
  const completionDayMap = new Map<string, DailyCompletionPoint>()

  for (const task of tasks) {
    const sla = getTaskSlaState(task, referenceDate)
    const bucket = bucketMap.get(task.bucketName) ?? {
      bucketName: task.bucketName,
      total: 0,
      open: 0,
      overdue: 0,
      completed: 0,
      completedOnTime: 0,
      completedLate: 0,
      slaRate: null,
    }

    bucket.total += 1

    if (task.status === 'completed') {
      completed += 1
      bucket.completed += 1

      const dueKey = getPlannerDueDateKey(task.dueDateTime)
      const completedKey = getLocalDateKey(task.completedDateTime)
      if (completedKey) {
        const dayPoint = completionDayMap.get(completedKey) ?? {
          date: completedKey,
          total: 0,
          onTime: 0,
          late: 0,
          noDueDate: 0,
        }
        dayPoint.total += 1
        if (!dueKey) {
          dayPoint.noDueDate += 1
        } else if (sla === 'on_time') {
          dayPoint.onTime += 1
        } else {
          dayPoint.late += 1
        }
        completionDayMap.set(completedKey, dayPoint)
      }

      if (dueKey) {
        completedWithDueDate += 1
        if (sla === 'on_time') {
          completedOnTime += 1
          bucket.completedOnTime += 1
        } else {
          completedLate += 1
          bucket.completedLate += 1
        }
      }
    } else {
      bucket.open += 1
      if (task.status === 'in_progress') inProgress += 1
      else notStarted += 1

      if (sla === 'overdue') {
        overdue += 1
        bucket.overdue += 1
      } else if (sla === 'due_today') {
        dueToday += 1
      } else if (sla === 'no_due_date') {
        noDueDate += 1
      }
    }

    bucketMap.set(task.bucketName, bucket)
  }

  const byBucket = Array.from(bucketMap.values())
    .map((b) => {
      const evaluated = b.completedOnTime + b.completedLate
      return {
        ...b,
        slaRate:
          evaluated > 0 ? Math.round((b.completedOnTime / evaluated) * 100) : null,
      }
    })
    .sort((a, b) => b.total - a.total)

  const completionsByDay = Array.from(completionDayMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  )

  const slaRate =
    completedWithDueDate > 0
      ? Math.round((completedOnTime / completedWithDueDate) * 100)
      : null

  return {
    total: tasks.length,
    open: notStarted + inProgress,
    notStarted,
    inProgress,
    completed,
    overdue,
    dueToday,
    noDueDate,
    completedWithDueDate,
    completedOnTime,
    completedLate,
    slaRate,
    byBucket,
    completionsByDay,
  }
}
