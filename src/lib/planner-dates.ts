import { addDays, format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

/**
 * Extracts a YYYY-MM-DD calendar date key from a Microsoft Planner dueDateTime.
 *
 * Microsoft Planner stores due dates at midnight UTC (e.g. "2026-12-11T00:00:00Z").
 * Parsing that string in a negative timezone like America/Sao_Paulo (UTC-3)
 * would shift it to the previous day ("2026-12-10 21:00").
 * Reading the ISO date prefix directly guarantees the exact same calendar day
 * shown inside Microsoft Planner.
 */
export function getPlannerDueDateKey(dueDateTime: string | null | undefined): string | null {
  if (!dueDateTime) return null
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(dueDateTime.trim())
  if (match) return match[1]
  const parsed = parseISO(dueDateTime)
  if (Number.isNaN(parsed.getTime())) return null
  return format(parsed, 'yyyy-MM-dd')
}

/**
 * Extracts a local YYYY-MM-DD calendar date key from an exact timestamp
 * such as completedDateTime (when the user actually finished the card).
 */
export function getLocalDateKey(isoDateTime: string | null | undefined): string | null {
  if (!isoDateTime) return null
  const trimmed = isoDateTime.trim()
  // If date-only string, keep it verbatim without timezone shifting
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const parsed = parseISO(trimmed)
  if (Number.isNaN(parsed.getTime())) return null
  return format(parsed, 'yyyy-MM-dd')
}

/**
 * Returns today's calendar date key (YYYY-MM-DD) in the user's local timezone.
 */
export function getTodayDateKey(referenceDate = new Date()): string {
  return format(referenceDate, 'yyyy-MM-dd')
}

/**
 * Converts a YYYY-MM-DD key into a local noon Date object safe for date-fns
 * formatting and arithmetic (noon avoids DST midnight edge cases).
 */
export function dateKeyToLocalDate(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0)
}

/**
 * Adds (or subtracts) calendar days from a YYYY-MM-DD key.
 */
export function shiftDateKey(dateKey: string, days: number): string {
  return format(addDays(dateKeyToLocalDate(dateKey), days), 'yyyy-MM-dd')
}

/**
 * Builds an ISO UTC midnight string matching Microsoft Planner's dueDateTime format
 * (e.g. "2026-12-11T00:00:00Z") for a day offset from today.
 */
export function plannerUtcDueIsoOffset(
  daysFromToday: number,
  referenceDate = new Date()
): string {
  const key = shiftDateKey(getTodayDateKey(referenceDate), daysFromToday)
  return `${key}T00:00:00Z`
}

/**
 * Formats a Planner dueDateTime (UTC date-only) as dd/MM/yyyy without timezone drift.
 */
export function formatPlannerDueDate(dueDateTime: string | null | undefined): string {
  const key = getPlannerDueDateKey(dueDateTime)
  if (!key) return 'Sem prazo'
  return format(dateKeyToLocalDate(key), 'dd/MM/yyyy', { locale: ptBR })
}

/**
 * Formats a Planner dueDateTime in long pt-BR format without timezone drift.
 */
export function formatPlannerDueDateLong(dueDateTime: string | null | undefined): string {
  const key = getPlannerDueDateKey(dueDateTime)
  if (!key) return 'Sem prazo'
  return format(dateKeyToLocalDate(key), "dd 'de' MMMM 'de' yyyy", {
    locale: ptBR,
  })
}

/**
 * Evaluates whether a completed task with a due date was completed on time.
 * Compares the local completion date key against the Planner UTC calendar due key.
 */
export function isCompletedOnTime(
  dueDateTime: string | null | undefined,
  completedDateTime: string | null | undefined
): boolean | null {
  const dueKey = getPlannerDueDateKey(dueDateTime)
  if (!dueKey) return null
  const completedKey = getLocalDateKey(completedDateTime)
  if (!completedKey) return true
  return completedKey <= dueKey
}
