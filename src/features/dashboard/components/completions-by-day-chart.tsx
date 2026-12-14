import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { dateKeyToLocalDate } from '@/lib/planner-dates'
import { type DailyCompletionPoint } from '@/features/tasks/data/data'

interface CompletionsByDayChartProps {
  data: DailyCompletionPoint[]
}

export function CompletionsByDayChart({ data }: CompletionsByDayChartProps) {
  const chartData = data.map((item) => ({
    ...item,
    label: format(dateKeyToLocalDate(item.date), 'dd/MM', { locale: ptBR }),
  }))

  if (chartData.length === 0) {
    return (
      <div className='flex h-72 items-center justify-center text-sm text-muted-foreground'>
        Nenhuma conclusão registrada com completedDateTime ainda.
      </div>
    )
  }

  return (
    <ResponsiveContainer width='100%' height={300}>
      <BarChart
        data={chartData}
        margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
      >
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
        <Bar
          dataKey='onTime'
          name='No prazo'
          stackId='done'
          fill='#10b981'
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey='late'
          name='Fora do prazo'
          stackId='done'
          fill='#f59e0b'
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey='noDueDate'
          name='Sem prazo'
          stackId='done'
          fill='#94a3b8'
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
