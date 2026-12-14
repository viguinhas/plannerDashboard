import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  Calendar,
  CheckCircle2,
  FolderKanban,
  Loader2,
  Tag,
  User,
} from 'lucide-react'
import { formatPlannerDueDateLong } from '@/lib/planner-dates'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { getTaskSlaState, priorities, statuses } from '../data/data'
import { type Task } from '../data/schema'
import { useTasks } from './tasks-provider'

function SlaBadge({ task }: { task: Task }) {
  const sla = getTaskSlaState(task)
  switch (sla) {
    case 'on_time':
      return (
        <Badge className='bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400'>
          Concluída no prazo
        </Badge>
      )
    case 'late':
      return (
        <Badge className='bg-amber-500/15 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400'>
          Concluída fora do prazo
        </Badge>
      )
    case 'overdue':
      return <Badge variant='destructive'>Atrasada</Badge>
    case 'due_today':
      return (
        <Badge className='bg-primary/15 text-primary hover:bg-primary/20'>
          Vence hoje
        </Badge>
      )
    case 'upcoming':
      return <Badge variant='secondary'>No prazo</Badge>
    default:
      return <Badge variant='outline'>Sem prazo</Badge>
  }
}

export function TaskDetailSheet({ tasks }: { tasks: Task[] }) {
  const { selectedTask, setSelectedTask, pendingTaskIds, onCompleteTask } =
    useTasks()

  const currentTask = selectedTask
    ? (tasks.find((t) => t.id === selectedTask.id) ?? selectedTask)
    : null

  if (!currentTask) return null

  const isCompleted =
    currentTask.status === 'completed' || currentTask.percentComplete >= 100
  const isUpdating = pendingTaskIds.has(currentTask.id)
  const statusObj = statuses.find((s) => s.value === currentTask.status)
  const priorityObj = priorities.find((p) => p.value === currentTask.priority)

  return (
    <Sheet
      open={Boolean(currentTask)}
      onOpenChange={(open) => {
        if (!open) setSelectedTask(null)
      }}
    >
      <SheetContent className='flex flex-col sm:max-w-lg'>
        <SheetHeader className='text-start'>
          <div className='mb-1 flex flex-wrap items-center gap-2'>
            <Badge variant='outline' className='font-mono text-xs'>
              {currentTask.shortCode}
            </Badge>
            <SlaBadge task={currentTask} />
          </div>
          <SheetTitle className='text-lg leading-snug'>
            {currentTask.title}
          </SheetTitle>
          <SheetDescription>
            Card do Microsoft Planner sincronizado via Power Automate.
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 space-y-5 overflow-y-auto px-4 py-2'>
          {currentTask.description && (
            <div className='rounded-lg border bg-muted/40 p-3 text-sm leading-relaxed text-foreground'>
              {currentTask.description}
            </div>
          )}

          <div className='grid grid-cols-2 gap-4 text-sm'>
            <div className='space-y-1'>
              <span className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                <FolderKanban className='size-3.5' />
                Coluna do Planner
              </span>
              <p className='font-medium'>{currentTask.bucketName}</p>
            </div>

            <div className='space-y-1'>
              <span className='text-xs text-muted-foreground'>Progresso</span>
              <div className='flex items-center gap-1.5 font-medium'>
                {statusObj?.icon && (
                  <statusObj.icon className='size-4 text-muted-foreground' />
                )}
                <span>
                  {statusObj?.label} ({currentTask.percentComplete}%)
                </span>
              </div>
            </div>

            <div className='space-y-1'>
              <span className='text-xs text-muted-foreground'>Prioridade</span>
              <div className='flex items-center gap-1.5 font-medium'>
                {priorityObj?.icon && (
                  <priorityObj.icon className='size-4 text-muted-foreground' />
                )}
                <span>{priorityObj?.label}</span>
              </div>
            </div>

            <div className='space-y-1'>
              <span className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                <Calendar className='size-3.5' />
                Prazo
              </span>
              <p className='font-medium'>
                {formatPlannerDueDateLong(currentTask.dueDateTime)}
              </p>
            </div>

            {currentTask.completedDateTime && (
              <div className='col-span-2 space-y-1'>
                <span className='flex items-center gap-1.5 text-xs text-muted-foreground'>
                  <CheckCircle2 className='size-3.5 text-emerald-600' />
                  Concluída em
                </span>
                <p className='font-medium'>
                  {format(
                    parseISO(currentTask.completedDateTime),
                    "dd/MM/yyyy 'às' HH:mm",
                    { locale: ptBR }
                  )}
                </p>
              </div>
            )}
          </div>

          <Separator />

          <div className='space-y-2'>
            <span className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
              <User className='size-3.5' />
              Responsável
            </span>
            {currentTask.assignees.length > 0 ? (
              <div className='flex flex-wrap gap-1.5'>
                {currentTask.assignees.map((person) => (
                  <Badge key={person} variant='secondary'>
                    {person}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className='text-sm text-muted-foreground'>Não atribuído</p>
            )}
          </div>

          {currentTask.labels.length > 0 && (
            <div className='space-y-2'>
              <span className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
                <Tag className='size-3.5' />
                Etiquetas
              </span>
              <div className='flex flex-wrap gap-1.5'>
                {currentTask.labels.map((label) => (
                  <Badge key={label} variant='outline'>
                    {label}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <Separator />

          <div className='space-y-1 text-xs text-muted-foreground'>
            <p>
              <span className='font-medium'>Planner Task ID:</span>{' '}
              <code className='rounded bg-muted px-1 py-0.5'>
                {currentTask.id}
              </code>
            </p>
          </div>
        </div>

        <SheetFooter className='border-t pt-4'>
          {isCompleted ? (
            <div className='flex w-full items-center justify-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400'>
              <CheckCircle2 className='size-4' />
              Demanda concluída no Planner (100%)
            </div>
          ) : (
            <Button
              className='w-full gap-2'
              disabled={isUpdating}
              onClick={() => onCompleteTask(currentTask)}
            >
              {isUpdating ? (
                <Loader2 className='size-4 animate-spin' />
              ) : (
                <CheckCircle2 className='size-4' />
              )}
              {isUpdating ? 'Concluindo no Planner...' : 'Concluir no Planner'}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
