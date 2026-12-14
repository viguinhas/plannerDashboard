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
import { type BucketSlaSummary } from '@/features/tasks/data/data'

interface BucketSlaChartProps {
  buckets: BucketSlaSummary[]
}

export function BucketSlaChart({ buckets }: BucketSlaChartProps) {
  if (buckets.length === 0) {
    return (
      <div className='flex h-72 items-center justify-center text-sm text-muted-foreground'>
        Sem dados por bucket.
      </div>
    )
  }

  return (
    <ResponsiveContainer width='100%' height={310}>
      <BarChart
        data={buckets}
        margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
      >
        <CartesianGrid strokeDasharray='3 3' className='stroke-muted' />
        <XAxis
          dataKey='bucketName'
          stroke='#888888'
          fontSize={11}
          tickLine={false}
          axisLine={false}
          interval={0}
          tickFormatter={(v: string) =>
            v.length > 14 ? `${v.slice(0, 14)}…` : v
          }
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
          dataKey='completedOnTime'
          name='No prazo'
          stackId='sla'
          fill='#10b981'
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey='completedLate'
          name='Com atraso'
          stackId='sla'
          fill='#f59e0b'
          radius={[0, 0, 0, 0]}
        />
        <Bar
          dataKey='open'
          name='Em aberto'
          fill='#3b82f6'
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
