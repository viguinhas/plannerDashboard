import { useEffect, useMemo, useState } from 'react'
import { getRouteApi } from '@tanstack/react-router'
import {
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FolderKanban,
  Loader2,
} from 'lucide-react'
import {
  formatPlannerDueDate,
  getTodayDateKey,
} from '@/lib/planner-dates'
import { cn } from '@/lib/utils'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DataTablePagination, DataTableToolbar } from '@/components/data-table'
import {
  type AgendaDateFilter,
  calculateSlaMetrics,
  filterTasksByAgenda,
  getOverdueTasks,
  priorities,
  statuses,
} from '../data/data'
import { type Task } from '../data/schema'
import { DateAgendaStrip } from './date-agenda-strip'
import { tasksColumns as columns } from './tasks-columns'
import { useTasks } from './tasks-provider'

const route = getRouteApi('/_authenticated/tasks/')

export type TasksTableProps = {
  data: Task[]
  isLoading?: boolean
  /**
   * Optional controlled/standalone mode for tests without TanStack Router URL state.
   */
  useLocalStateOnly?: boolean
  referenceDate?: Date
}

function useOptionalUrlTableState(useLocalStateOnly: boolean) {
  const [localGlobalFilter, setLocalGlobalFilter] = useState('')
  const [localColumnFilters, setLocalColumnFilters] =
    useState<ColumnFiltersState>([])
  const [localPagination, setLocalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  if (useLocalStateOnly) {
    return {
      globalFilter: localGlobalFilter,
      onGlobalFilterChange: setLocalGlobalFilter,
      columnFilters: localColumnFilters,
      onColumnFiltersChange: setLocalColumnFilters,
      pagination: localPagination,
      onPaginationChange: setLocalPagination,
      ensurePageInRange: () => {},
    }
  }

  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useTableUrlState({
    search: route.useSearch(),
    navigate: route.useNavigate(),
    pagination: { defaultPage: 1, defaultPageSize: 10 },
    globalFilter: { enabled: true, key: 'filter' },
    columnFilters: [
      { columnId: 'status', searchKey: 'status', type: 'array' },
      { columnId: 'priority', searchKey: 'priority', type: 'array' },
      { columnId: 'bucketName', searchKey: 'bucket', type: 'array' },
    ],
  })
}

export function TasksTable({
  data,
  isLoading = false,
  useLocalStateOnly = false,
  referenceDate,
}: TasksTableProps) {
  const todayKey = useMemo(
    () => getTodayDateKey(referenceDate),
    [referenceDate]
  )

  const [rowSelection, setRowSelection] = useState({})
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'dueDateTime', desc: false },
  ])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  // Default filter is Hoje as requested
  const [agendaFilter, setAgendaFilter] = useState<AgendaDateFilter>(todayKey)
  const [overdueExpanded, setOverdueExpanded] = useState(false)

  const { pendingTaskIds, onCompleteTask, setSelectedTask } = useTasks()

  const {
    globalFilter,
    onGlobalFilterChange,
    columnFilters,
    onColumnFiltersChange,
    pagination,
    onPaginationChange,
    ensurePageInRange,
  } = useOptionalUrlTableState(useLocalStateOnly)

  const metrics = useMemo(
    () => calculateSlaMetrics(data, referenceDate),
    [data, referenceDate]
  )

  const overdueTasks = useMemo(
    () => getOverdueTasks(data, referenceDate),
    [data, referenceDate]
  )

  const bucketOptions = useMemo(() => {
    const names = Array.from(new Set(data.map((t) => t.bucketName))).sort()
    return names.map((name) => ({
      label: name,
      value: name,
      icon: FolderKanban,
    }))
  }, [data])

  const filteredByAgenda = useMemo(
    () => filterTasksByAgenda(data, agendaFilter, referenceDate),
    [data, agendaFilter, referenceDate]
  )

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredByAgenda,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      globalFilter,
      pagination,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    globalFilterFn: (row, _columnId, filterValue) => {
      const searchValue = String(filterValue).toLowerCase()
      const task = row.original
      return (
        task.title.toLowerCase().includes(searchValue) ||
        task.shortCode.toLowerCase().includes(searchValue) ||
        task.bucketName.toLowerCase().includes(searchValue) ||
        task.assignees.some((a) => a.toLowerCase().includes(searchValue))
      )
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    onPaginationChange,
    onGlobalFilterChange,
    onColumnFiltersChange,
  })

  const pageCount = table.getPageCount()
  useEffect(() => {
    ensurePageInRange(pageCount)
  }, [pageCount, ensurePageInRange])

  const activeStatusFilter =
    (table.getColumn('status')?.getFilterValue() as string[] | undefined) ?? []

  const handleQuickSummaryClick = (
    kind: 'due_today' | 'overdue' | 'in_progress' | 'completed'
  ) => {
    if (kind === 'due_today') {
      setAgendaFilter(todayKey)
      table.getColumn('status')?.setFilterValue(undefined)
    } else if (kind === 'overdue') {
      setAgendaFilter('overdue')
      table.getColumn('status')?.setFilterValue(undefined)
    } else if (kind === 'in_progress') {
      setAgendaFilter('all')
      table.getColumn('status')?.setFilterValue(['in_progress'])
    } else if (kind === 'completed') {
      setAgendaFilter('all')
      table.getColumn('status')?.setFilterValue(['completed'])
    }
    table.setPageIndex(0)
  }

  return (
    <div className='flex flex-1 flex-col gap-4'>
      {/* Faixa de dias no topo — Hoje selecionado por padrão */}
      <DateAgendaStrip
        tasks={data}
        selectedFilter={agendaFilter}
        referenceDate={referenceDate}
        onSelectFilter={(next) => {
          setAgendaFilter(next)
          table.setPageIndex(0)
        }}
      />

      {/* Indicadores operacionais: Vencem hoje, Atrasadas, Em andamento e Concluídas */}
      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
        <button
          type='button'
          onClick={() => handleQuickSummaryClick('due_today')}
          className='text-start'
        >
          <Card
            className={cn(
              'py-3 transition-colors hover:border-primary/60',
              agendaFilter === todayKey &&
                activeStatusFilter.length === 0 &&
                'border-primary ring-1 ring-primary/25'
            )}
          >
            <CardContent className='flex items-center justify-between px-4'>
              <div>
                <p className='text-xs font-medium text-muted-foreground'>
                  Vencem hoje
                </p>
                <p className='mt-0.5 text-2xl font-bold'>{metrics.dueToday}</p>
              </div>
              <CalendarClock className='size-5 text-primary' />
            </CardContent>
          </Card>
        </button>

        <button
          type='button'
          onClick={() => handleQuickSummaryClick('overdue')}
          className='text-start'
        >
          <Card
            className={cn(
              'py-3 transition-colors hover:border-destructive/60',
              agendaFilter === 'overdue' &&
                'border-destructive ring-1 ring-destructive/25',
              metrics.overdue > 0 && agendaFilter !== 'overdue' && 'border-destructive/30'
            )}
          >
            <CardContent className='flex items-center justify-between px-4'>
              <div>
                <p className='text-xs font-medium text-muted-foreground'>
                  Atrasadas
                </p>
                <p className='mt-0.5 text-2xl font-bold text-destructive'>
                  {metrics.overdue}
                </p>
              </div>
              <AlertTriangle className='size-5 text-destructive' />
            </CardContent>
          </Card>
        </button>

        <button
          type='button'
          onClick={() => handleQuickSummaryClick('in_progress')}
          className='text-start'
        >
          <Card
            className={cn(
              'py-3 transition-colors hover:border-blue-500/60',
              activeStatusFilter.length === 1 &&
                activeStatusFilter[0] === 'in_progress' &&
                'border-blue-500 ring-1 ring-blue-500/25'
            )}
          >
            <CardContent className='flex items-center justify-between px-4'>
              <div>
                <p className='text-xs font-medium text-muted-foreground'>
                  Em andamento
                </p>
                <p className='mt-0.5 text-2xl font-bold text-blue-600 dark:text-blue-400'>
                  {metrics.inProgress}
                </p>
              </div>
              <Clock className='size-5 text-blue-600 dark:text-blue-400' />
            </CardContent>
          </Card>
        </button>

        <button
          type='button'
          onClick={() => handleQuickSummaryClick('completed')}
          className='text-start'
        >
          <Card
            className={cn(
              'py-3 transition-colors hover:border-emerald-500/60',
              activeStatusFilter.length === 1 &&
                activeStatusFilter[0] === 'completed' &&
                'border-emerald-500 ring-1 ring-emerald-500/25'
            )}
          >
            <CardContent className='flex items-center justify-between px-4'>
              <div>
                <p className='text-xs font-medium text-muted-foreground'>
                  Concluídas
                </p>
                <p className='mt-0.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400'>
                  {metrics.completed}
                </p>
              </div>
              <CheckCircle2 className='size-5 text-emerald-600 dark:text-emerald-400' />
            </CardContent>
          </Card>
        </button>
      </div>

      {/* Painel de acesso permanente às Atrasadas mesmo quando outro dia está selecionado */}
      {overdueTasks.length > 0 && agendaFilter !== 'overdue' && (
        <div className='rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='flex items-center gap-2 text-sm'>
              <AlertTriangle className='size-4 text-destructive' />
              <span className='font-medium text-destructive'>
                {overdueTasks.length}{' '}
                {overdueTasks.length === 1
                  ? 'demanda atrasada em aberto'
                  : 'demandas atrasadas em aberto'}
              </span>
              <span className='hidden text-xs text-muted-foreground sm:inline'>
                (acessível mesmo filtrando outra data)
              </span>
            </div>

            <div className='flex items-center gap-2'>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                className='h-7 gap-1 px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive'
                onClick={() => setOverdueExpanded((prev) => !prev)}
              >
                {overdueExpanded ? (
                  <>
                    Ocultar lista <ChevronUp className='size-3.5' />
                  </>
                ) : (
                  <>
                    Ver atrasadas <ChevronDown className='size-3.5' />
                  </>
                )}
              </Button>
              <Button
                type='button'
                variant='outline'
                size='sm'
                className='h-7 border-destructive/40 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive'
                onClick={() => handleQuickSummaryClick('overdue')}
              >
                Filtrar atrasadas
              </Button>
            </div>
          </div>

          {overdueExpanded && (
            <div className='mt-2.5 space-y-1.5 border-t border-destructive/20 pt-2.5'>
              {overdueTasks.map((task) => {
                const isUpdating = pendingTaskIds.has(task.id)
                return (
                  <div
                    key={task.id}
                    className='flex flex-wrap items-center justify-between gap-2 rounded-md bg-background/80 px-2.5 py-1.5 text-xs'
                  >
                    <div className='flex min-w-0 flex-wrap items-center gap-2'>
                      <button
                        type='button'
                        onClick={() => setSelectedTask(task)}
                        className='truncate font-medium hover:underline'
                      >
                        {task.title}
                      </button>
                      <Badge variant='secondary' className='text-[10px]'>
                        {task.bucketName}
                      </Badge>
                      <span className='font-medium text-destructive'>
                        Prazo: {formatPlannerDueDate(task.dueDateTime)}
                      </span>
                    </div>
                    <Button
                      type='button'
                      size='sm'
                      variant='outline'
                      disabled={isUpdating}
                      onClick={() => onCompleteTask(task)}
                      className='h-7 gap-1 px-2 text-xs'
                    >
                      {isUpdating ? (
                        <Loader2 className='size-3 animate-spin' />
                      ) : (
                        <CheckCircle2 className='size-3 text-emerald-600' />
                      )}
                      {isUpdating ? 'Concluindo...' : 'Concluir'}
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      <DataTableToolbar
        table={table}
        searchPlaceholder='Buscar demanda, coluna ou responsável...'
        filters={[
          {
            columnId: 'status',
            title: 'Progresso',
            options: statuses,
          },
          {
            columnId: 'priority',
            title: 'Prioridade',
            options: priorities,
          },
          {
            columnId: 'bucketName',
            title: 'Coluna do Planner',
            options: bucketOptions,
          },
        ]}
      />

      <div className='overflow-hidden rounded-md border bg-card'>
        <Table className='min-w-2xl'>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    className={cn(
                      header.column.columnDef.meta?.className,
                      header.column.columnDef.meta?.thClassName
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center text-muted-foreground'
                >
                  Carregando demandas do Planner...
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className={cn(
                    row.original.status === 'completed' && 'bg-muted/25'
                  )}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        cell.column.columnDef.meta?.className,
                        cell.column.columnDef.meta?.tdClassName
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center text-muted-foreground'
                >
                  Nenhuma demanda encontrada para os filtros selecionados.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} className='mt-auto' />
    </div>
  )
}
