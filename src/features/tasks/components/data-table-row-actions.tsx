import { DotsHorizontalIcon } from '@radix-ui/react-icons'
import { type Row } from '@tanstack/react-table'
import { CheckCircle2, Copy, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { type Task } from '../data/schema'
import { useTasks } from './tasks-provider'

type DataTableRowActionsProps = {
  row: Row<Task>
}

export function DataTableRowActions({ row }: DataTableRowActionsProps) {
  const task = row.original
  const { setSelectedTask, pendingTaskIds, onCompleteTask } = useTasks()
  const isCompleted = task.status === 'completed' || task.percentComplete >= 100
  const isUpdating = pendingTaskIds.has(task.id)

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          className='flex h-8 w-8 p-0 data-[state=open]:bg-muted'
        >
          <DotsHorizontalIcon className='h-4 w-4' />
          <span className='sr-only'>Abrir menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-48'>
        {!isCompleted && (
          <DropdownMenuItem
            disabled={isUpdating}
            onClick={() => onCompleteTask(task)}
          >
            <CheckCircle2 className='me-2 size-4 text-emerald-600' />
            Concluir no Planner
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => setSelectedTask(task)}>
          <Eye className='me-2 size-4' />
          Ver detalhes
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => {
            navigator.clipboard?.writeText(task.id)
            toast.info('ID do card copiado')
          }}
        >
          <Copy className='me-2 size-4' />
          Copiar ID do Planner
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
