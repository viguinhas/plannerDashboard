import { type ColumnDef } from '@tanstack/react-table'
import { formatPlannerDueDate, getPlannerDueDateKey } from '@/lib/planner-dates'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '@/components/data-table'
import {
  getTaskSlaState,
  priorities,
  priorityOrder,
  statuses,
  statusOrder,
} from '../data/data'
import { type Task } from '../data/schema'
import { DataTableRowActions } from './data-table-row-actions'
import { CompleteActionCell, TitleCell } from './tasks-column-cells'

export const tasksColumns: ColumnDef<Task>[] = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label='Selecionar todas as linhas'
        className='translate-y-0.5'
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label={`Selecionar linha ${row.original.title}`}
        className='translate-y-0.5'
      />
    ),
    enableSorting: false,
    enableHiding: false,
    meta: { className: 'w-10' },
  },
  {
    accessorKey: 'title',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Título' />
    ),
    meta: {
      className: 'min-w-64',
    },
    cell: ({ row }) => <TitleCell task={row.original} />,
  },
  {
    accessorKey: 'bucketName',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Coluna do Planner' />
    ),
    cell: ({ row }) => (
      <Badge variant='secondary' className='font-normal whitespace-nowrap'>
        {row.original.bucketName}
      </Badge>
    ),
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
  {
    accessorKey: 'assignees',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Responsável' />
    ),
    enableSorting: false,
    cell: ({ row }) => {
      const assignees = row.original.assignees
      if (assignees.length === 0) {
        return (
          <span className='text-xs text-muted-foreground'>Não atribuído</span>
        )
      }
      return (
        <div className='flex items-center gap-1 text-xs whitespace-nowrap'>
          <span className='max-w-36 truncate'>{assignees[0]}</span>
          {assignees.length > 1 && (
            <Badge variant='outline' className='h-5 px-1 text-[10px]'>
              +{assignees.length - 1}
            </Badge>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: 'dueDateTime',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Prazo' />
    ),
    sortingFn: (rowA, rowB) => {
      const a = getPlannerDueDateKey(rowA.original.dueDateTime)
      const b = getPlannerDueDateKey(rowB.original.dueDateTime)
      if (!a && !b) return 0
      if (!a) return 1
      if (!b) return -1
      return a.localeCompare(b)
    },
    cell: ({ row }) => {
      const task = row.original
      const sla = getTaskSlaState(task)
      const dueLabel = formatPlannerDueDate(task.dueDateTime)

      return (
        <div className='flex flex-col gap-0.5 whitespace-nowrap'>
          <span
            className={cn(
              'text-sm font-medium',
              sla === 'overdue' && 'text-destructive',
              sla === 'due_today' && 'text-primary',
              !task.dueDateTime && 'font-normal text-muted-foreground'
            )}
          >
            {dueLabel}
          </span>
          <span
            className={cn(
              'text-[11px]',
              sla === 'overdue' && 'font-medium text-destructive',
              sla === 'due_today' && 'font-medium text-primary',
              sla === 'on_time' && 'text-emerald-600 dark:text-emerald-400',
              sla === 'late' && 'text-amber-600 dark:text-amber-400',
              (sla === 'upcoming' || sla === 'no_due_date') &&
                'text-muted-foreground'
            )}
          >
            {sla === 'overdue' && 'Atrasada'}
            {sla === 'due_today' && 'Vence hoje'}
            {sla === 'on_time' && 'Concluída no prazo'}
            {sla === 'late' && 'Concluída fora do prazo'}
            {sla === 'upcoming' && 'Agendada'}
            {sla === 'no_due_date' && 'Sem vencimento'}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Progresso' />
    ),
    sortingFn: (rowA, rowB) =>
      statusOrder[rowA.original.status] - statusOrder[rowB.original.status],
    cell: ({ row }) => {
      const task = row.original
      const status = statuses.find((s) => s.value === task.status)
      if (!status) return null

      return (
        <div className='flex min-w-28 flex-col gap-1 whitespace-nowrap'>
          <div className='flex items-center gap-1.5'>
            {status.icon && (
              <status.icon
                className={cn(
                  'size-3.5',
                  status.value === 'completed'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : status.value === 'in_progress'
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-muted-foreground'
                )}
              />
            )}
            <span className='text-xs font-medium'>{status.label}</span>
            <span className='ms-auto font-mono text-[11px] text-muted-foreground'>
              {task.percentComplete}%
            </span>
          </div>
          <div className='h-1.5 w-full overflow-hidden rounded-full bg-muted'>
            <div
              className={cn(
                'h-full rounded-full transition-all',
                task.percentComplete >= 100
                  ? 'bg-emerald-500'
                  : task.percentComplete > 0
                    ? 'bg-blue-500'
                    : 'bg-muted-foreground/30'
              )}
              style={{ width: `${Math.max(task.percentComplete, 4)}%` }}
            />
          </div>
        </div>
      )
    },
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
  {
    accessorKey: 'priority',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title='Prioridade' />
    ),
    sortingFn: (rowA, rowB) =>
      priorityOrder[rowA.original.priority] -
      priorityOrder[rowB.original.priority],
    cell: ({ row }) => {
      const priority = priorities.find(
        (priority) => priority.value === row.getValue('priority')
      )
      if (!priority) return null

      return (
        <div className='flex items-center gap-1.5 whitespace-nowrap'>
          {priority.icon && (
            <priority.icon
              className={cn(
                'size-4',
                priority.value === 'urgent' && 'text-destructive',
                priority.value === 'important' &&
                  'text-amber-600 dark:text-amber-400',
                priority.value === 'medium' && 'text-muted-foreground',
                priority.value === 'low' && 'text-muted-foreground/70'
              )}
            />
          )}
          <span className='text-sm'>{priority.label}</span>
        </div>
      )
    },
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
  {
    id: 'complete',
    header: () => <span className='text-xs font-medium'>Ação</span>,
    cell: ({ row }) => <CompleteActionCell task={row.original} />,
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: 'actions',
    cell: ({ row }) => <DataTableRowActions row={row} />,
    enableSorting: false,
    enableHiding: false,
  },
]
