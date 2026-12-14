import {
  type DailySnapshot,
  type PlannerPriority,
  type PlannerStatus,
  type Task,
} from '@/features/tasks/data/schema'
import { createDemoSnapshots, createDemoTasks } from '@/features/tasks/data/tasks'
import { type AutomateConfigState } from '@/stores/automate-config-store'
import { useAuthStore } from '@/stores/auth-store'

const DEMO_STORAGE_KEY = 'planner-seb-demo-tasks-v2'

export type PlannerServiceConfig = Pick<
  AutomateConfigState,
  | 'mode'
  | 'apiBaseUrl'
  | 'listTasksUrl'
  | 'listMethod'
  | 'completeTaskUrl'
  | 'historyUrl'
  | 'usePlainTextPost'
  | 'simulateCompleteError'
>

export interface CompleteTaskConfirmation {
  taskId: string
  status: PlannerStatus
  percentComplete: number
  completedDateTime: string | null
  alreadyCompleted?: boolean
}

interface RawPlannerBucket {
  id?: string
  name?: string
}

interface RawPlannerTask {
  id?: string
  shortCode?: string
  title?: string
  description?: string
  bucketId?: string
  bucketName?: string
  bucket?: string
  status?: string
  percentComplete?: number
  priority?: number | string
  dueDateTime?: string | null
  completedDateTime?: string | null
  createdDateTime?: string | null
  assignees?: string[] | string
  assignedTo?: string[] | string
  assignments?: Record<string, unknown>
  labels?: string[] | string
  appliedCategories?: Record<string, boolean>
  etag?: string
  '@odata.etag'?: string
}

function loadDemoTasks(): Task[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Task[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // Ignore storage parse error and recreate demo tasks
  }
  const initial = createDemoTasks()
  saveDemoTasks(initial)
  return initial
}

function saveDemoTasks(items: Task[]): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // Ignore storage quota errors
  }
}

export function resetDemoTasks(): Task[] {
  const fresh = createDemoTasks()
  saveDemoTasks(fresh)
  return fresh
}

function mapPriority(raw: number | string | undefined): PlannerPriority {
  if (typeof raw === 'number') {
    if (raw <= 1) return 'urgent'
    if (raw <= 3) return 'important'
    if (raw <= 5) return 'medium'
    return 'low'
  }
  const normalized = String(raw ?? '').toLowerCase().trim()
  if (['urgent', 'urgente', 'critical', '1'].includes(normalized)) return 'urgent'
  if (['important', 'importante', 'high', 'alta', '3'].includes(normalized))
    return 'important'
  if (['low', 'baixa', '9'].includes(normalized)) return 'low'
  return 'medium'
}

function mapStatus(
  rawStatus: string | undefined,
  percentComplete: number | undefined
): { status: PlannerStatus; percentComplete: number } {
  if (typeof percentComplete === 'number') {
    if (percentComplete >= 100) return { status: 'completed', percentComplete: 100 }
    if (percentComplete > 0) return { status: 'in_progress', percentComplete }
    return { status: 'not_started', percentComplete: 0 }
  }

  const normalized = String(rawStatus ?? '').toLowerCase().trim()
  if (['completed', 'done', 'concluida', 'concluída'].includes(normalized)) {
    return { status: 'completed', percentComplete: 100 }
  }
  if (['in_progress', 'in progress', 'em andamento'].includes(normalized)) {
    return { status: 'in_progress', percentComplete: 50 }
  }
  return { status: 'not_started', percentComplete: 0 }
}

function normalizeStringArray(
  input: string[] | string | undefined,
  fallbackMap?: Record<string, unknown>
): string[] {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean)
  }
  if (typeof input === 'string' && input.trim()) {
    return input
      .split(/[;,]/)
      .map((v) => v.trim())
      .filter(Boolean)
  }
  if (fallbackMap && typeof fallbackMap === 'object') {
    return Object.entries(fallbackMap)
      .filter(([, value]) => Boolean(value))
      .map(([key]) => key)
  }
  return []
}

export function normalizeAutomateBoardResponse(payload: unknown): Task[] {
  let rawTasks: RawPlannerTask[] = []
  let rawBuckets: RawPlannerBucket[] = []

  if (Array.isArray(payload)) {
    rawTasks = payload as RawPlannerTask[]
  } else if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>
    if (Array.isArray(obj.tasks)) rawTasks = obj.tasks as RawPlannerTask[]
    else if (Array.isArray(obj.value)) rawTasks = obj.value as RawPlannerTask[]
    else if (Array.isArray(obj.items)) rawTasks = obj.items as RawPlannerTask[]

    if (Array.isArray(obj.buckets)) rawBuckets = obj.buckets as RawPlannerBucket[]
  }

  const bucketLookup = new Map<string, string>()
  for (const b of rawBuckets) {
    if (b.id && b.name) bucketLookup.set(b.id, b.name)
  }

  return rawTasks.map((raw, index) => {
    const id = String(raw.id ?? `task-${index + 1}`)
    const shortCode =
      raw.shortCode ||
      (id.length > 8 ? `PLN-${id.slice(-4).toUpperCase()}` : id.toUpperCase())
    const bucketId = String(raw.bucketId ?? 'default')
    const bucketName =
      raw.bucketName ||
      raw.bucket ||
      bucketLookup.get(bucketId) ||
      'Sem coluna'

    const { status, percentComplete } = mapStatus(raw.status, raw.percentComplete)

    return {
      id,
      shortCode,
      title: String(raw.title ?? 'Demanda sem título'),
      description: raw.description,
      bucketId,
      bucketName,
      status,
      percentComplete,
      priority: mapPriority(raw.priority),
      dueDateTime: raw.dueDateTime ?? null,
      completedDateTime: raw.completedDateTime ?? null,
      createdDateTime: raw.createdDateTime ?? new Date().toISOString(),
      assignees: normalizeStringArray(
        raw.assignees ?? raw.assignedTo,
        raw.assignments
      ),
      labels: normalizeStringArray(raw.labels, raw.appliedCategories),
      etag: raw.etag ?? raw['@odata.etag'],
    }
  })
}

async function callEndpoint<T>(
  url: string,
  method: 'GET' | 'POST',
  body: Record<string, unknown> | undefined,
  options: { usePlainTextPost: boolean; includeBearerToken: boolean }
): Promise<T> {
  const headers: Record<string, string> = {}

  if (options.includeBearerToken) {
    const token = useAuthStore.getState().auth.accessToken
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  const init: RequestInit = {
    method,
    headers,
  }

  if (method === 'POST') {
    headers['Content-Type'] = options.usePlainTextPost
      ? 'text/plain;charset=UTF-8'
      : 'application/json'
    init.body = JSON.stringify(body ?? {})
  }

  const response = await fetch(url, init)
  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new Error(
      `Falha na integração (HTTP ${response.status})${errorText ? `: ${errorText.slice(0, 180)}` : ''}`
    )
  }

  const text = await response.text()
  if (!text) return {} as T
  try {
    return JSON.parse(text) as T
  } catch {
    return { raw: text } as T
  }
}

export async function fetchPlannerBoard(
  config: PlannerServiceConfig
): Promise<{
  tasks: Task[]
  source: 'demo' | 'api' | 'automate'
  syncedAt: string
}> {
  if (config.mode === 'api' && config.apiBaseUrl.trim()) {
    const base = config.apiBaseUrl.trim().replace(/\/+$/, '')
    const rawPayload = await callEndpoint<unknown>(`${base}/tasks`, 'GET', undefined, {
      usePlainTextPost: false,
      includeBearerToken: true,
    })
    return {
      tasks: normalizeAutomateBoardResponse(rawPayload),
      source: 'api',
      syncedAt: new Date().toISOString(),
    }
  }

  if (config.mode === 'automate' && config.listTasksUrl.trim()) {
    const rawPayload = await callEndpoint<unknown>(
      config.listTasksUrl.trim(),
      config.listMethod,
      config.listMethod === 'POST' ? { action: 'list_tasks' } : undefined,
      {
        usePlainTextPost: config.usePlainTextPost,
        includeBearerToken: !config.usePlainTextPost,
      }
    )
    return {
      tasks: normalizeAutomateBoardResponse(rawPayload),
      source: 'automate',
      syncedAt: new Date().toISOString(),
    }
  }

  return {
    tasks: loadDemoTasks(),
    source: 'demo',
    syncedAt: new Date().toISOString(),
  }
}

/**
 * Marks a Planner task as Completed (percentComplete = 100).
 * Only resolves after receiving confirmation from the Planner backend / Power Automate flow.
 * If the card is already at 100%, returns its current state idempotently.
 */
export async function completePlannerTask(
  config: PlannerServiceConfig,
  task: Task
): Promise<Task> {
  // Idempotent guard: if already 100%, keep current completed state
  if (task.percentComplete >= 100 || task.status === 'completed') {
    return {
      ...task,
      status: 'completed',
      percentComplete: 100,
    }
  }

  if (config.mode === 'api' && config.apiBaseUrl.trim()) {
    const base = config.apiBaseUrl.trim().replace(/\/+$/, '')
    const confirmation = await callEndpoint<Partial<CompleteTaskConfirmation>>(
      `${base}/tasks/${encodeURIComponent(task.id)}/complete`,
      'POST',
      { taskId: task.id },
      { usePlainTextPost: false, includeBearerToken: true }
    )

    const confirmedPercent =
      typeof confirmation.percentComplete === 'number'
        ? confirmation.percentComplete
        : 100
    const { status, percentComplete } = mapStatus(
      confirmation.status,
      confirmedPercent
    )
    if (status !== 'completed' && percentComplete < 100) {
      throw new Error(
        'O Planner não confirmou a conclusão da demanda (percentComplete < 100).'
      )
    }

    return {
      ...task,
      status: 'completed',
      percentComplete: 100,
      completedDateTime:
        confirmation.completedDateTime ?? new Date().toISOString(),
    }
  }

  if (config.mode === 'automate' && config.completeTaskUrl.trim()) {
    const confirmation = await callEndpoint<Partial<CompleteTaskConfirmation>>(
      config.completeTaskUrl.trim(),
      'POST',
      { taskId: task.id },
      {
        usePlainTextPost: config.usePlainTextPost,
        includeBearerToken: !config.usePlainTextPost,
      }
    )

    const confirmedPercent =
      typeof confirmation.percentComplete === 'number'
        ? confirmation.percentComplete
        : 100
    const { status, percentComplete } = mapStatus(
      confirmation.status,
      confirmedPercent
    )
    if (status !== 'completed' && percentComplete < 100) {
      throw new Error(
        'O fluxo do Power Automate não confirmou percentComplete = 100.'
      )
    }

    return {
      ...task,
      status: 'completed',
      percentComplete: 100,
      completedDateTime:
        confirmation.completedDateTime ?? new Date().toISOString(),
    }
  }

  // Demo mode: simulate realistic network round-trip before confirming
  await new Promise((resolve) => setTimeout(resolve, 350))

  if (config.simulateCompleteError) {
    throw new Error(
      'Simulação de erro: o fluxo do Power Automate não confirmou a conclusão no Planner.'
    )
  }

  const nowIso = new Date().toISOString()
  const updatedTask: Task = {
    ...task,
    status: 'completed',
    percentComplete: 100,
    completedDateTime: nowIso,
  }

  const current = loadDemoTasks()
  saveDemoTasks(current.map((item) => (item.id === task.id ? updatedTask : item)))
  return updatedTask
}

export async function fetchPlannerHistory(
  config: PlannerServiceConfig,
  currentTasks: Task[]
): Promise<{ snapshots: DailySnapshot[]; source: 'demo' | 'api' | 'automate' }> {
  let rawPayload: unknown
  let source: 'api' | 'automate'

  if (config.mode === 'api' && config.apiBaseUrl.trim()) {
    const base = config.apiBaseUrl.trim().replace(/\/+$/, '')
    rawPayload = await callEndpoint<unknown>(`${base}/history`, 'GET', undefined, {
      usePlainTextPost: false,
      includeBearerToken: true,
    })
    source = 'api'
  } else if (config.mode === 'automate' && config.historyUrl.trim()) {
    rawPayload = await callEndpoint<unknown>(
      config.historyUrl.trim(),
      config.listMethod,
      config.listMethod === 'POST' ? { action: 'list_snapshots' } : undefined,
      {
        usePlainTextPost: config.usePlainTextPost,
        includeBearerToken: !config.usePlainTextPost,
      }
    )
    source = 'automate'
  } else {
    return {
      snapshots: createDemoSnapshots(currentTasks),
      source: 'demo',
    }
  }

  let rawList: Record<string, unknown>[] = []
  if (Array.isArray(rawPayload)) {
    rawList = rawPayload as Record<string, unknown>[]
  } else if (rawPayload && typeof rawPayload === 'object') {
    const obj = rawPayload as Record<string, unknown>
    if (Array.isArray(obj.snapshots))
      rawList = obj.snapshots as Record<string, unknown>[]
    else if (Array.isArray(obj.value))
      rawList = obj.value as Record<string, unknown>[]
  }

  const snapshots: DailySnapshot[] = rawList.map((item) => ({
    date: String(item.date ?? item.SnapshotDate ?? '').slice(0, 10),
    total: Number(item.total ?? item.Total ?? 0),
    open: Number(item.open ?? item.Open ?? 0),
    inProgress: Number(item.inProgress ?? item.InProgress ?? 0),
    completed: Number(item.completed ?? item.Completed ?? 0),
    overdue: Number(item.overdue ?? item.Overdue ?? 0),
    completedOnTime: Number(item.completedOnTime ?? item.CompletedOnTime ?? 0),
    completedLate: Number(item.completedLate ?? item.CompletedLate ?? 0),
  }))

  return {
    snapshots: snapshots.filter((s) => Boolean(s.date)),
    source,
  }
}
