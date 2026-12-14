import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CheckCircle2, ClockAlert, MinusCircle } from 'lucide-react'
import { formatPlannerDueDate } from '@/lib/planner-dates'
import { Badge } from '@/components/ui/badge'
import { getTaskSlaState } from '@/features/tasks/data/data'
import { type Task } from '@/features/tasks/data/schema'

interface RecentDeliveriesProps {
  tasks: Task[]
}

export function RecentDeliveries({ tasks }: RecentDeliveriesProps) {
  const completed = tasks
    .filter((t) => t.status === 'completed')
    .sort((a, b) => {
      const da = a.completedDateTime ? new Date(a.completedDateTime).getTime() : 0
      const db = b.completedDateTime ? new Date(b.completedDateTime).getTime() : 0
      return db - da
    })
    .slice(0, 6)

  if (completed.length === 0) {
    return (
      <p className='py-8 text-center text-sm text-muted-foreground'>
        Nenhuma demanda concluída ainda.
      </p>
    )
  }

  return (
    <div className='space-y-4'>
      {completed.map((task) => {
        const sla = getTaskSlaState(task)
        const isOnTime = sla === 'on_time'
        const isLate = sla === 'late'

        return (
          <div
            key={task.id}
            className='flex items-start justify-between gap-3 border-b pb-3 last:border-b-0 last:pb-0'
          >
            <div className='flex items-start gap-2.5'>
              <div className='mt-0.5'>
                {isOnTime ? (
                  <CheckCircle2 className='size-4 text-emerald-600 dark:text-emerald-400' />
                ) : isLate ? (
                  <ClockAlert className='size-4 text-amber-600 dark:text-amber-400' />
                ) : (
                  <MinusCircle className='size-4 text-muted-foreground' />
                )}
              </div>
              <div className='space-y-1'>
                <p className='text-sm leading-snug font-medium'>{task.title}</p>
                <p className='text-xs text-muted-foreground'>
                  {task.bucketName} · Prazo: {formatPlannerDueDate(task.dueDateTime)}
                  {task.completedDateTime &&
                    ` · Concluída ${format(parseISO(task.completedDateTime), 'dd/MM/yyyy', { locale: ptBR })}`}
                </p>
              </div>
            </div>
            <Badge
              variant='secondary'
              className={
                isOnTime
                  ? 'shrink-0 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                  : isLate
                    ? 'shrink-0 bg-amber-500/15 text-amber-700 dark:text-amber-400'
                    : 'shrink-0'
              }
            >
              {isOnTime ? 'No prazo' : isLate ? 'Fora do prazo' : 'Sem prazo'}
            </Badge>
          </div>
        )
      })}
    </div>
  )
}
