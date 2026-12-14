import { CheckCircle2, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { type Task } from '../data/schema'
import { useTasks } from './tasks-provider'

export function CompleteActionCell({ task }: { task: Task }) {
  const { pendingTaskIds, onCompleteTask } = useTasks()
  const isCompleted = task.status === 'completed' || task.percentComplete >= 100
  const isUpdating = pendingTaskIds.has(task.id)

  if (isCompleted) {
    return (
      <Badge
        variant='secondary'
        className='gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
      >
        <CheckCircle2 className='size-3.5' />
        Concluída
      </Badge>
    )
  }

  return (
    <Button
      type='button'
      size='sm'
      variant='outline'
      disabled={isUpdating}
      onClick={() => onCompleteTask(task)}
      aria-label={`Concluir ${task.title}`}
      className='h-8 gap-1.5 border-emerald-600/30 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300'
    >
      {isUpdating ? (
        <>
          <Loader2 className='size-3.5 animate-spin' />
          Concluindo...
        </>
      ) : (
        <>
          <CheckCircle2 className='size-3.5' />
          Concluir
        </>
      )}
    </Button>
  )
}

export function TitleCell({ task }: { task: Task }) {
  const { setSelectedTask } = useTasks()
  const isCompleted = task.status === 'completed'

  return (
    <div className='flex flex-col gap-1 py-0.5'>
      <div className='flex items-center gap-2'>
        <button
          type='button'
          onClick={() => setSelectedTask(task)}
          className={cn(
            'text-start font-medium hover:underline',
            isCompleted && 'text-muted-foreground line-through'
          )}
        >
          {task.title}
        </button>
      </div>
      <div className='flex flex-wrap items-center gap-1.5'>
        <span className='font-mono text-[11px] text-muted-foreground'>
          {task.shortCode}
        </span>
        {task.labels.slice(0, 2).map((label) => (
          <Badge
            key={label}
            variant='outline'
            className='h-4.5 px-1.5 text-[10px] font-normal'
          >
            {label}
          </Badge>
        ))}
      </div>
    </div>
  )
}
