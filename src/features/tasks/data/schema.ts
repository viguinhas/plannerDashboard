import { z } from 'zod'

export const plannerStatusSchema = z.enum([
  'not_started',
  'in_progress',
  'completed',
])

export const plannerPrioritySchema = z.enum([
  'urgent',
  'important',
  'medium',
  'low',
])

export const taskSchema = z.object({
  id: z.string(),
  shortCode: z.string(),
  title: z.string(),
  description: z.string().optional(),
  bucketId: z.string(),
  bucketName: z.string(),
  status: plannerStatusSchema,
  percentComplete: z.number().min(0).max(100),
  priority: plannerPrioritySchema,
  dueDateTime: z.string().nullable(),
  completedDateTime: z.string().nullable(),
  createdDateTime: z.string(),
  assignees: z.array(z.string()),
  labels: z.array(z.string()),
  etag: z.string().optional(),
})

export type PlannerStatus = z.infer<typeof plannerStatusSchema>
export type PlannerPriority = z.infer<typeof plannerPrioritySchema>
export type Task = z.infer<typeof taskSchema>

export const snapshotTaskSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  bucketName: z.string(),
  status: plannerStatusSchema,
  priority: plannerPrioritySchema,
  dueDateTime: z.string().nullable(),
  completedDateTime: z.string().nullable(),
})

export const dailySnapshotSchema = z.object({
  date: z.string(), // YYYY-MM-DD
  total: z.number(),
  open: z.number(),
  inProgress: z.number(),
  completed: z.number(),
  overdue: z.number(),
  completedOnTime: z.number(),
  completedLate: z.number(),
  tasks: z.array(snapshotTaskSummarySchema).optional(),
})

export type SnapshotTaskSummary = z.infer<typeof snapshotTaskSummarySchema>
export type DailySnapshot = z.infer<typeof dailySnapshotSchema>
