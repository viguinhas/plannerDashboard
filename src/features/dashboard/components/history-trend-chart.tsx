import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { type DailySnapshot } from '@/features/tasks/data/schema'

interface HistoryTrendChartProps {
  snapshots: DailySnapshot[]
}

export function HistoryTrendChart({ snapshots }: HistoryTrendChartProps) {
  const chartData = snapshots.map((snap) => ({
    ...snap,
    label: format(parseISO(snap.date), 'dd/MM', { locale: ptBR }),
  }))

  if (chartData.length === 0) {
    return (
      <div className='flex h-72 items-center justify-center text-sm text-muted-foreground'>
        Nenhum snapshot diário encontrado ainda.
      </div>
    )
  }

  return (
    <ResponsiveContainer width='100%' height={310}>
      <AreaChart
        data={chartData}
        margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
      >
        <defs>
          <linearGradient id='fillCompleted' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='5%' stopColor='#10b981' stopOpacity={0.35} />
            <stop offset='95%' stopColor='#10b981' stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id='fillOpen' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='5%' stopColor='#3b82f6' stopOpacity={0.3} />
            <stop offset='95%' stopColor='#3b82f6' stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id='fillOverdue' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='5%' stopColor='#ef4444' stopOpacity={0.3} />
            <stop offset='95%' stopColor='#ef4444' stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
        <XAxis
          dataKey='label'
          stroke='#888888'
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke='#888888'
          fontSize={12}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <Tooltip
          contentStyle={{
            borderRadius: '8px',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--card)',
            color: 'var(--card-foreground)',
            fontSize: '12px',
          }}
        />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Area
          type='monotone'
          dataKey='completed'
          name='Concluídas'
          stroke='#10b981'
          strokeWidth={2}
          fill='url(#fillCompleted)'
        />
        <Area
          type='monotone'
          dataKey='open'
          name='Em aberto'
          stroke='#3b82f6'
          strokeWidth={2}
          fill='url(#fillOpen)'
        />
        <Area
          type='monotone'
          dataKey='overdue'
          name='Atrasadas'
          stroke='#ef4444'
          strokeWidth={2}
          fill='url(#fillOverdue)'
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
