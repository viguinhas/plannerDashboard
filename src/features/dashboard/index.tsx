import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Info,
  ListTodo,
  RefreshCw,
  Target,
  Workflow,
} from 'lucide-react'
import { usePlannerBoard, usePlannerHistory } from '@/hooks/use-planner-data'
import { useAutomateConfigStore } from '@/stores/automate-config-store'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { calculateSlaMetrics } from '@/features/tasks/data/data'
import { BucketSlaChart } from './components/bucket-sla-chart'
import { CompletionsByDayChart } from './components/completions-by-day-chart'
import { HistoryTrendChart } from './components/history-trend-chart'
import { RecentDeliveries } from './components/recent-deliveries'
import { SnapshotInspector } from './components/snapshot-inspector'

export function Dashboard() {
  const boardName = useAutomateConfigStore((s) => s.boardName)
  const { data: boardData, isFetching, refetch } = usePlannerBoard()
  const tasks = useMemo(() => boardData?.tasks ?? [], [boardData?.tasks])
  const { data: historyData } = usePlannerHistory(tasks)

  const metrics = useMemo(() => calculateSlaMetrics(tasks), [tasks])
  const snapshots = historyData?.snapshots ?? []

  const sourceLabel =
    boardData?.source === 'api'
      ? 'API Corporativa (Entra ID)'
      : boardData?.source === 'automate'
        ? 'Power Automate'
        : 'Modo Demonstração'

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <div className='flex items-center gap-2'>
          <Link to='/settings'>
            <Badge
              variant={boardData?.source === 'demo' ? 'secondary' : 'default'}
              className='cursor-pointer gap-1.5 py-1'
            >
              <Workflow className='size-3.5' />
              {sourceLabel}
            </Badge>
          </Link>
          <ThemeSwitch />
          <ConfigDrawer />
        </div>
      </Header>

      <Main className='space-y-5'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>
              Histórico & SLA — {boardName}
            </h1>
            <p className='text-sm text-muted-foreground'>
              Conclusões por dia (completedDateTime), percentual no prazo entre
              demandas com vencimento e retratos diários no SharePoint.
            </p>
          </div>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => refetch()}
              disabled={isFetching}
              className='gap-1.5'
            >
              <RefreshCw
                className={isFetching ? 'size-3.5 animate-spin' : 'size-3.5'}
              />
              Sincronizar
            </Button>
            <Button size='sm' asChild className='gap-1.5'>
              <Link to='/tasks'>
                <ListTodo className='size-3.5' />
                Abrir Demandas
              </Link>
            </Button>
          </div>
        </div>

        {boardData?.source === 'demo' && (
          <Alert>
            <Info className='size-4' />
            <AlertTitle>Modo Demonstração ativo</AlertTitle>
            <AlertDescription>
              Métricas calculadas sobre dados simulados do Microsoft Planner.
              Para ligar ao ambiente corporativo da SEB, configure a integração
              em{' '}
              <Link to='/settings' className='font-medium underline'>
                Configurações → Integração
              </Link>
              .
            </AlertDescription>
          </Alert>
        )}

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-5'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>
                Concluídas no Prazo
              </CardTitle>
              <Target className='size-4 text-emerald-600 dark:text-emerald-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>
                {metrics.slaRate !== null ? `${metrics.slaRate}%` : '—'}
              </div>
              <p className='text-xs text-muted-foreground'>
                {metrics.completedOnTime} de {metrics.completedWithDueDate}{' '}
                concluídas com prazo
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Vencem hoje</CardTitle>
              <CalendarClock className='size-4 text-primary' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{metrics.dueToday}</div>
              <p className='text-xs text-muted-foreground'>
                Demandas abertas com prazo hoje
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Atrasadas</CardTitle>
              <AlertTriangle className='size-4 text-destructive' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold text-destructive'>
                {metrics.overdue}
              </div>
              <p className='text-xs text-muted-foreground'>
                Abertas com prazo anterior a hoje
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>
                Em andamento
              </CardTitle>
              <Clock className='size-4 text-blue-600 dark:text-blue-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{metrics.inProgress}</div>
              <p className='text-xs text-muted-foreground'>
                {metrics.notStarted} não iniciadas · {metrics.open} abertas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Concluídas</CardTitle>
              <CheckCircle2 className='size-4 text-emerald-600 dark:text-emerald-400' />
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>{metrics.completed}</div>
              <p className='text-xs text-muted-foreground'>
                De {metrics.total} demandas no board
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue='completions' className='space-y-4'>
          <TabsList>
            <TabsTrigger value='completions'>
              Conclusões & SLA
            </TabsTrigger>
            <TabsTrigger value='snapshots'>
              Snapshots Diários SharePoint ({snapshots.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value='completions' className='space-y-4'>
            <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
              <Card className='col-span-1 lg:col-span-4'>
                <CardHeader>
                  <CardTitle className='text-base'>
                    Conclusões por dia (completedDateTime)
                  </CardTitle>
                  <CardDescription>
                    Agrupamento diário das demandas concluídas separadas por
                    cumprimento do prazo registrado no card
                  </CardDescription>
                </CardHeader>
                <CardContent className='ps-2'>
                  <CompletionsByDayChart data={metrics.completionsByDay} />
                </CardContent>
              </Card>

              <Card className='col-span-1 lg:col-span-3'>
                <CardHeader>
                  <CardTitle className='text-base'>
                    Entregas Recentes & SLA
                  </CardTitle>
                  <CardDescription>
                    Comparação entre o prazo do card (UTC seguro) e
                    completedDateTime
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <RecentDeliveries tasks={tasks} />
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className='text-base'>
                  Desempenho por Coluna do Planner
                </CardTitle>
                <CardDescription>
                  Volume de entregas no prazo, fora do prazo e demandas em
                  aberto por coluna
                </CardDescription>
              </CardHeader>
              <CardContent className='ps-2'>
                <BucketSlaChart buckets={metrics.byBucket} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value='snapshots' className='space-y-4'>
            <Card>
              <CardHeader>
                <CardTitle className='text-base'>
                  Evolução Histórica do Board (SharePoint)
                </CardTitle>
                <CardDescription>
                  Série gerada pela coleta diária agendada no Power Automate
                  para mostrar como o board estava em dias anteriores
                </CardDescription>
              </CardHeader>
              <CardContent className='ps-2'>
                <HistoryTrendChart snapshots={snapshots} />
              </CardContent>
            </Card>

            <SnapshotInspector
              snapshots={snapshots}
              source={historyData?.source ?? 'demo'}
            />
          </TabsContent>
        </Tabs>
      </Main>
    </>
  )
}
