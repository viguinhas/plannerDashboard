import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  AlertTriangle,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react'
import {
  dateKeyToLocalDate,
  getPlannerDueDateKey,
  getTodayDateKey,
  shiftDateKey,
} from '@/lib/planner-dates'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { type Task } from '../data/schema'

export type AgendaDateFilter = 'all' | 'overdue' | 'no_due_date' | string

interface DateAgendaStripProps {
  tasks: Task[]
  selectedFilter: AgendaDateFilter
  onSelectFilter: (filter: AgendaDateFilter) => void
  referenceDate?: Date
}

const VISIBLE_DAYS = 10

export function DateAgendaStrip({
  tasks,
  selectedFilter,
  onSelectFilter,
  referenceDate,
}: DateAgendaStripProps) {
  const todayKey = useMemo(
    () => getTodayDateKey(referenceDate),
    [referenceDate]
  )
  const [windowStartKey, setWindowStartKey] = useState<string>(() =>
    shiftDateKey(todayKey, -2)
  )

  const stats = useMemo(() => {
    const byDay = new Map<
      string,
      { total: number; open: number; completed: number }
    >()
    let overdueCount = 0
    let noDueDateCount = 0

    for (const task of tasks) {
      const dueKey = getPlannerDueDateKey(task.dueDateTime)
      if (!dueKey) {
        noDueDateCount += 1
        continue
      }

      const entry = byDay.get(dueKey) ?? { total: 0, open: 0, completed: 0 }
      entry.total += 1
      if (task.status === 'completed') {
        entry.completed += 1
      } else {
        entry.open += 1
        if (dueKey < todayKey) {
          overdueCount += 1
        }
      }
      byDay.set(dueKey, entry)
    }

    return { byDay, overdueCount, noDueDateCount, totalCount: tasks.length }
  }, [tasks, todayKey])

  const dayKeys = useMemo(() => {
    return Array.from({ length: VISIBLE_DAYS }, (_, idx) =>
      shiftDateKey(windowStartKey, idx)
    )
  }, [windowStartKey])

  const handleShiftDays = (delta: number) => {
    setWindowStartKey((prev) => shiftDateKey(prev, delta))
  }

  const handleJumpToday = () => {
    setWindowStartKey(shiftDateKey(todayKey, -2))
    onSelectFilter(todayKey)
  }

  const rangeLabel = `${format(dateKeyToLocalDate(dayKeys[0]), "dd 'de' MMM", { locale: ptBR })} – ${format(dateKeyToLocalDate(dayKeys[dayKeys.length - 1]), "dd 'de' MMM", { locale: ptBR })}`

  return (
    <div
      className='rounded-xl border bg-card p-3 shadow-xs sm:p-4'
      aria-label='Faixa de agenda por dia'
    >
      <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
        <div className='flex flex-wrap items-center gap-1.5'>
          <Button
            type='button'
            size='sm'
            variant={selectedFilter === 'all' ? 'default' : 'outline'}
            className='h-8 gap-1.5 text-xs'
            onClick={() => onSelectFilter('all')}
          >
            <Layers className='size-3.5' />
            Todos os dias
            <Badge
              variant={selectedFilter === 'all' ? 'secondary' : 'outline'}
              className='ms-0.5 h-5 px-1.5 text-[11px]'
            >
              {stats.totalCount}
            </Badge>
          </Button>

          <Button
            type='button'
            size='sm'
            variant={selectedFilter === 'overdue' ? 'destructive' : 'outline'}
            className={cn(
              'h-8 gap-1.5 text-xs',
              selectedFilter !== 'overdue' &&
                stats.overdueCount > 0 &&
                'border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive'
            )}
            onClick={() =>
              onSelectFilter(selectedFilter === 'overdue' ? todayKey : 'overdue')
            }
          >
            <AlertTriangle className='size-3.5' />
            Atrasadas
            <Badge
              variant={
                selectedFilter === 'overdue'
                  ? 'secondary'
                  : stats.overdueCount > 0
                    ? 'destructive'
                    : 'outline'
              }
              className='ms-0.5 h-5 px-1.5 text-[11px]'
            >
              {stats.overdueCount}
            </Badge>
          </Button>

          <Button
            type='button'
            size='sm'
            variant={selectedFilter === 'no_due_date' ? 'default' : 'outline'}
            className='h-8 gap-1.5 text-xs'
            onClick={() =>
              onSelectFilter(
                selectedFilter === 'no_due_date' ? todayKey : 'no_due_date'
              )
            }
          >
            <CalendarOff className='size-3.5' />
            Sem prazo
            <Badge
              variant={
                selectedFilter === 'no_due_date' ? 'secondary' : 'outline'
              }
              className='ms-0.5 h-5 px-1.5 text-[11px]'
            >
              {stats.noDueDateCount}
            </Badge>
          </Button>
        </div>

        <div className='flex items-center gap-1.5'>
          <span className='hidden items-center gap-1 text-xs font-medium text-muted-foreground sm:inline-flex'>
            <CalendarDays className='size-3.5' />
            {rangeLabel}
          </span>
          <Button
            type='button'
            variant={selectedFilter === todayKey ? 'secondary' : 'outline'}
            size='sm'
            className='h-7 px-2 text-xs'
            onClick={handleJumpToday}
          >
            Hoje
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-7'
            onClick={() => handleShiftDays(-7)}
            aria-label='Semana anterior'
          >
            <ChevronLeft className='size-4' />
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-7'
            onClick={() => handleShiftDays(7)}
            aria-label='Próxima semana'
          >
            <ChevronRight className='size-4' />
          </Button>
        </div>
      </div>

      <div className='grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10'>
        {dayKeys.map((key) => {
          const dayDate = dateKeyToLocalDate(key)
          const dayStats = stats.byDay.get(key) ?? {
            total: 0,
            open: 0,
            completed: 0,
          }
          const isToday = key === todayKey
          const isPast = key < todayKey
          const isSelected = selectedFilter === key
          const hasOverdue = isPast && dayStats.open > 0
          const allDone = dayStats.total > 0 && dayStats.open === 0

          return (
            <button
              key={key}
              type='button'
              data-date-key={key}
              aria-pressed={isSelected}
              onClick={() => onSelectFilter(isSelected ? 'all' : key)}
              className={cn(
                'group flex flex-col items-center justify-between rounded-lg border px-2 py-2 text-center transition-all hover:border-primary/50 hover:bg-accent/60',
                isSelected &&
                  'border-primary bg-primary text-primary-foreground shadow-xs hover:bg-primary/95',
                !isSelected &&
                  isToday &&
                  'border-primary/60 bg-primary/5 ring-1 ring-primary/20',
                !isSelected &&
                  hasOverdue &&
                  'border-destructive/40 bg-destructive/5',
                !isSelected && dayStats.open === 0 && dayStats.total === 0 && 'opacity-70'
              )}
            >
              <span
                className={cn(
                  'text-[11px] font-medium uppercase tracking-wide',
                  isSelected
                    ? 'text-primary-foreground/85'
                    : isToday
                      ? 'text-primary'
                      : 'text-muted-foreground'
                )}
              >
                {isToday
                  ? 'Hoje'
                  : format(dayDate, 'EEE', { locale: ptBR }).replace('.', '')}
              </span>

              <div className='my-0.5 flex items-baseline gap-1'>
                <span className='text-lg leading-none font-bold'>
                  {format(dayDate, 'dd')}
                </span>
                <span
                  className={cn(
                    'text-[10px] uppercase',
                    isSelected
                      ? 'text-primary-foreground/75'
                      : 'text-muted-foreground'
                  )}
                >
                  {format(dayDate, 'MMM', { locale: ptBR }).replace('.', '')}
                </span>
              </div>

              <div className='mt-1 flex items-center justify-center gap-1'>
                {dayStats.open > 0 ? (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                      isSelected
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : hasOverdue
                          ? 'bg-destructive/15 text-destructive'
                          : isToday
                            ? 'bg-primary/15 text-primary'
                            : 'bg-muted text-foreground'
                    )}
                  >
                    {dayStats.open}{' '}
                    <span className='font-normal opacity-85'>
                      {dayStats.open === 1 ? 'aberta' : 'abertas'}
                    </span>
                  </span>
                ) : allDone ? (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium',
                      isSelected
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                    )}
                  >
                    <CheckCircle2 className='size-3' />0 abertas
                  </span>
                ) : (
                  <span
                    className={cn(
                      'text-[11px]',
                      isSelected
                        ? 'text-primary-foreground/70'
                        : 'text-muted-foreground/70'
                    )}
                  >
                    0
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
