import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { CalendarClock } from 'lucide-react'
import { dateKeyToLocalDate } from '@/lib/planner-dates'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { type DailySnapshot } from '@/features/tasks/data/schema'

interface SnapshotInspectorProps {
  snapshots: DailySnapshot[]
  source: 'demo' | 'api' | 'automate'
}

export function SnapshotInspector({
  snapshots,
  source,
}: SnapshotInspectorProps) {
  const ordered = useMemo(
    () => [...snapshots].sort((a, b) => b.date.localeCompare(a.date)),
    [snapshots]
  )

  const [selectedDate, setSelectedDate] = useState<string>(
    ordered[0]?.date ?? ''
  )

  const current =
    ordered.find((s) => s.date === selectedDate) ?? ordered[0] ?? null

  if (!current) {
    return (
      <Card>
        <CardContent className='py-10 text-center text-sm text-muted-foreground'>
          Nenhum snapshot disponível. Configure a coleta diária no SharePoint
          via fluxo agendado do Power Automate.
        </CardContent>
      </Card>
    )
  }

  const evaluated = current.completedOnTime + current.completedLate
  const slaDay =
    evaluated > 0 ? Math.round((current.completedOnTime / evaluated) * 100) : null

  return (
    <div className='space-y-4'>
      <Card>
        <CardHeader className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <CardTitle className='flex items-center gap-2 text-base'>
              <CalendarClock className='size-4 text-primary' />
              Retrato diário do board (coleta agendada no SharePoint)
            </CardTitle>
            <CardDescription>
              Consulte como o board do Planner estava em dias anteriores a
              partir das cópias diárias gravadas por fluxo agendado no
              SharePoint.
            </CardDescription>
          </div>

          <div className='flex items-center gap-2'>
            <Badge variant={source === 'demo' ? 'secondary' : 'default'}>
              {source === 'demo' ? 'Snapshots Demo' : 'SharePoint Live'}
            </Badge>
            <Select
              value={current.date}
              onValueChange={(value) => setSelectedDate(value)}
            >
              <SelectTrigger className='w-44'>
                <SelectValue placeholder='Selecione o dia' />
              </SelectTrigger>
              <SelectContent>
                {ordered.map((snap) => (
                  <SelectItem key={snap.date} value={snap.date}>
                    {format(dateKeyToLocalDate(snap.date), 'dd/MM/yyyy (EEE)', {
                      locale: ptBR,
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent>
          <div className='mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5'>
            <div className='rounded-lg border p-3'>
              <p className='text-xs text-muted-foreground'>Total de cards</p>
              <p className='mt-1 text-2xl font-bold'>{current.total}</p>
            </div>
            <div className='rounded-lg border p-3'>
              <p className='text-xs text-muted-foreground'>Em aberto</p>
              <p className='mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400'>
                {current.open}
              </p>
            </div>
            <div className='rounded-lg border p-3'>
              <p className='text-xs text-muted-foreground'>Atrasadas no dia</p>
              <p className='mt-1 text-2xl font-bold text-destructive'>
                {current.overdue}
              </p>
            </div>
            <div className='rounded-lg border p-3'>
              <p className='text-xs text-muted-foreground'>Concluídas</p>
              <p className='mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400'>
                {current.completed}
              </p>
            </div>
            <div className='rounded-lg border p-3'>
              <p className='text-xs text-muted-foreground'>SLA acumulado</p>
              <p className='mt-1 text-2xl font-bold'>
                {slaDay !== null ? `${slaDay}%` : '—'}
              </p>
            </div>
          </div>

          <div className='overflow-hidden rounded-md border'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead className='text-right'>Total</TableHead>
                  <TableHead className='text-right'>Em aberto</TableHead>
                  <TableHead className='text-right'>Atrasadas</TableHead>
                  <TableHead className='text-right'>Concluídas</TableHead>
                  <TableHead className='text-right'>SLA no prazo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordered.map((snap) => {
                  const ev = snap.completedOnTime + snap.completedLate
                  const pct =
                    ev > 0 ? Math.round((snap.completedOnTime / ev) * 100) : null
                  return (
                    <TableRow
                      key={snap.date}
                      onClick={() => setSelectedDate(snap.date)}
                      className={
                        snap.date === current.date
                          ? 'cursor-pointer bg-muted/60 font-medium'
                          : 'cursor-pointer hover:bg-muted/30'
                      }
                    >
                      <TableCell>
                        {format(dateKeyToLocalDate(snap.date), 'dd/MM/yyyy', {
                          locale: ptBR,
                        })}
                      </TableCell>
                      <TableCell className='text-right'>{snap.total}</TableCell>
                      <TableCell className='text-right'>{snap.open}</TableCell>
                      <TableCell className='text-right text-destructive'>
                        {snap.overdue}
                      </TableCell>
                      <TableCell className='text-right text-emerald-600 dark:text-emerald-400'>
                        {snap.completed}
                      </TableCell>
                      <TableCell className='text-right'>
                        {pct !== null ? `${pct}%` : '—'}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
