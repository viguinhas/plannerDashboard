import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  FlaskConical,
  Loader2,
  Save,
  ShieldCheck,
  Workflow,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  PLANNER_BOARD_QUERY_KEY,
  PLANNER_HISTORY_QUERY_KEY,
} from '@/hooks/use-planner-data'
import { fetchPlannerBoard } from '@/services/planner-automate'
import {
  type DataSourceMode,
  type ListHttpMethod,
  useAutomateConfigStore,
} from '@/stores/automate-config-store'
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
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ContentSection } from '../components/content-section'

const EXAMPLE_LIST_RESPONSE = `{
  "tasks": [
    {
      "id": "task-id-do-planner",
      "title": "[TESTE TÉCNICO] Check do dashboard",
      "bucketId": "bucket-id-1",
      "percentComplete": 0,
      "priority": 3,
      "dueDateTime": "2026-12-15T00:00:00Z",
      "completedDateTime": null,
      "assignees": ["Victor Mendes"]
    }
  ],
  "buckets": [
    { "id": "bucket-id-1", "name": "Operações" }
  ]
}`

const EXAMPLE_COMPLETE_CONTRACT = `// Request (POST)
{ "taskId": "task-id-do-planner" }

// Response após validação do Plan Id + Update a task (Progress = Completed)
{
  "taskId": "task-id-do-planner",
  "status": "completed",
  "percentComplete": 100,
  "completedDateTime": "2026-12-11T19:55:00Z"
}`

export function SettingsAutomate() {
  const store = useAutomateConfigStore()
  const queryClient = useQueryClient()

  const [mode, setMode] = useState<DataSourceMode>(store.mode)
  const [boardName, setBoardName] = useState(store.boardName)
  const [apiBaseUrl, setApiBaseUrl] = useState(store.apiBaseUrl)
  const [listTasksUrl, setListTasksUrl] = useState(store.listTasksUrl)
  const [listMethod, setListMethod] = useState<ListHttpMethod>(store.listMethod)
  const [completeTaskUrl, setCompleteTaskUrl] = useState(store.completeTaskUrl)
  const [historyUrl, setHistoryUrl] = useState(store.historyUrl)
  const [usePlainTextPost, setUsePlainTextPost] = useState(
    store.usePlainTextPost
  )
  const [autoRefreshSeconds, setAutoRefreshSeconds] = useState(
    String(store.autoRefreshSeconds)
  )
  const [simulateCompleteError, setSimulateCompleteError] = useState(
    store.simulateCompleteError
  )
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    ok: boolean
    message: string
  } | null>(null)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()

    if (mode === 'api' && !apiBaseUrl.trim()) {
      toast.error('Informe a URL base da API corporativa.')
      return
    }

    if (mode === 'automate' && !listTasksUrl.trim()) {
      toast.error('Informe a URL do fluxo de leitura do Power Automate.')
      return
    }

    store.setConfig({
      mode,
      boardName: boardName.trim() || 'Board Operacional SEB',
      apiBaseUrl: apiBaseUrl.trim(),
      listTasksUrl: listTasksUrl.trim(),
      listMethod,
      completeTaskUrl: completeTaskUrl.trim(),
      historyUrl: historyUrl.trim(),
      usePlainTextPost,
      autoRefreshSeconds: Number(autoRefreshSeconds) || 0,
      simulateCompleteError,
    })

    queryClient.invalidateQueries({ queryKey: PLANNER_BOARD_QUERY_KEY })
    queryClient.invalidateQueries({ queryKey: PLANNER_HISTORY_QUERY_KEY })
    toast.success('Configuração salva!')
  }

  const handleTestConnection = async () => {
    if (mode === 'demo') {
      toast.info('Selecione API corporativa ou Power Automate para testar a conexão real.')
      return
    }

    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetchPlannerBoard({
        mode,
        apiBaseUrl: apiBaseUrl.trim(),
        listTasksUrl: listTasksUrl.trim(),
        listMethod,
        completeTaskUrl: completeTaskUrl.trim(),
        historyUrl: historyUrl.trim(),
        usePlainTextPost,
        simulateCompleteError,
      })
      const msg = `Conexão validada! ${res.tasks.length} demanda(s) lidas do Planner.`
      setTestResult({ ok: true, message: msg })
      toast.success(msg)
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Falha ao chamar o endpoint configurado.'
      setTestResult({ ok: false, message: msg })
      toast.error('Falha no teste de conexão', { description: msg })
    } finally {
      setTesting(false)
    }
  }

  return (
    <ContentSection
      title='Integração Corporativa & Power Automate'
      desc='Configure a origem dos dados do Microsoft Planner (Modo Demonstração, API interna autenticada via Entra ID ou Power Automate autenticado).'
    >
      <div className='space-y-6 pb-8'>
        <Alert>
          <ShieldCheck className='size-4' />
          <AlertTitle>Segurança e Governança SEB</AlertTitle>
          <AlertDescription className='text-xs leading-relaxed'>
            Em produção, mantenha o <strong>Plan Id</strong>, credenciais e URLs
            de gatilho com segredo no <strong>servidor / API interna</strong>{' '}
            protegida pelo <strong>Microsoft Entra ID</strong>. Nunca salve URLs
            sensíveis com assinatura (<code>?sig=</code>) no código-fonte ou no
            repositório.
          </AlertDescription>
        </Alert>

        <form onSubmit={handleSave} className='space-y-5'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2'>
              <Label htmlFor='mode'>Modo de integração</Label>
              <Select
                value={mode}
                onValueChange={(v) => setMode(v as DataSourceMode)}
              >
                <SelectTrigger id='mode'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='demo'>
                    Modo Demonstração (dados simulados)
                  </SelectItem>
                  <SelectItem value='api'>
                    API Interna Autenticada (Entra ID — Recomendado)
                  </SelectItem>
                  <SelectItem value='automate'>
                    Power Automate (chamada direta)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='space-y-2'>
              <Label htmlFor='boardName'>Nome do Board exibido</Label>
              <Input
                id='boardName'
                value={boardName}
                onChange={(e) => setBoardName(e.target.value)}
                placeholder='Ex: Board Operacional SEB'
              />
            </div>
          </div>

          {mode === 'api' && (
            <div className='space-y-2'>
              <Label htmlFor='apiBaseUrl'>URL base da API interna SEB</Label>
              <Input
                id='apiBaseUrl'
                value={apiBaseUrl}
                onChange={(e) => setApiBaseUrl(e.target.value)}
                placeholder='https://api-planner.seb.com.br/api'
                className='font-mono text-xs'
              />
              <p className='text-xs text-muted-foreground'>
                Endpoints esperados: <code>GET /tasks</code>,{' '}
                <code>POST /tasks/:taskId/complete</code> e{' '}
                <code>GET /history</code>. O token Bearer do Entra ID é enviado
                no header <code>Authorization</code>.
              </p>
            </div>
          )}

          {mode === 'automate' && (
            <>
              <div className='space-y-2'>
                <div className='flex items-center justify-between'>
                  <Label htmlFor='listTasksUrl'>
                    URL do fluxo — Leitura (List tasks + List buckets)
                  </Label>
                  <Badge variant='outline' className='font-mono text-[11px]'>
                    {listMethod}
                  </Badge>
                </div>
                <div className='flex gap-2'>
                  <Select
                    value={listMethod}
                    onValueChange={(v) => setListMethod(v as ListHttpMethod)}
                  >
                    <SelectTrigger className='w-28'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='POST'>POST</SelectItem>
                      <SelectItem value='GET'>GET</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    id='listTasksUrl'
                    value={listTasksUrl}
                    onChange={(e) => setListTasksUrl(e.target.value)}
                    placeholder='https://.../workflows/...'
                    className='font-mono text-xs'
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <div className='flex items-center justify-between'>
                  <Label htmlFor='completeTaskUrl'>
                    URL do fluxo — Conclusão (Update a task → Completed)
                  </Label>
                  <Badge variant='outline' className='font-mono text-[11px]'>
                    POST
                  </Badge>
                </div>
                <Input
                  id='completeTaskUrl'
                  value={completeTaskUrl}
                  onChange={(e) => setCompleteTaskUrl(e.target.value)}
                  placeholder='https://.../workflows/...'
                  className='font-mono text-xs'
                />
              </div>

              <div className='space-y-2'>
                <div className='flex items-center justify-between'>
                  <Label htmlFor='historyUrl'>
                    URL do fluxo — Snapshots diários SharePoint (opcional)
                  </Label>
                  <Badge variant='outline' className='font-mono text-[11px]'>
                    {listMethod}
                  </Badge>
                </div>
                <Input
                  id='historyUrl'
                  value={historyUrl}
                  onChange={(e) => setHistoryUrl(e.target.value)}
                  placeholder='https://.../workflows/...'
                  className='font-mono text-xs'
                />
              </div>

              <div className='flex items-center justify-between rounded-lg border p-3'>
                <div className='space-y-0.5 pe-3'>
                  <Label htmlFor='plainTextPost' className='text-sm'>
                    Enviar POST como text/plain (contorno CORS)
                  </Label>
                  <p className='text-xs text-muted-foreground'>
                    Evita preflight OPTIONS quando o fluxo não usa header{' '}
                    <code>Authorization</code>. Desative se usar Bearer token.
                  </p>
                </div>
                <Switch
                  id='plainTextPost'
                  checked={usePlainTextPost}
                  onCheckedChange={setUsePlainTextPost}
                />
              </div>
            </>
          )}

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-2 rounded-lg border p-3'>
              <Label htmlFor='autoRefresh' className='text-sm'>
                Atualização automática
              </Label>
              <Select
                value={autoRefreshSeconds}
                onValueChange={setAutoRefreshSeconds}
              >
                <SelectTrigger id='autoRefresh' className='h-8'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='0'>Manual</SelectItem>
                  <SelectItem value='60'>A cada 1 minuto</SelectItem>
                  <SelectItem value='300'>A cada 5 minutos</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {mode === 'demo' && (
              <div className='flex items-center justify-between rounded-lg border p-3'>
                <div className='space-y-0.5 pe-3'>
                  <Label htmlFor='simulateError' className='text-sm'>
                    Simular erro na ação Concluir
                  </Label>
                  <p className='text-xs text-muted-foreground'>
                    Útil para validar o estado de erro sem alterar o card na
                    tela.
                  </p>
                </div>
                <Switch
                  id='simulateError'
                  checked={simulateCompleteError}
                  onCheckedChange={setSimulateCompleteError}
                />
              </div>
            )}
          </div>

          {testResult && (
            <div
              className={
                testResult.ok
                  ? 'flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400'
                  : 'flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive'
              }
            >
              <CheckCircle2 className='size-4 shrink-0' />
              <span>{testResult.message}</span>
            </div>
          )}

          <div className='flex flex-wrap items-center gap-2'>
            <Button type='submit' className='gap-1.5'>
              <Save className='size-4' />
              Salvar configuração
            </Button>
            {mode !== 'demo' && (
              <Button
                type='button'
                variant='outline'
                disabled={testing}
                onClick={handleTestConnection}
                className='gap-1.5'
              >
                {testing ? (
                  <Loader2 className='size-4 animate-spin' />
                ) : (
                  <FlaskConical className='size-4' />
                )}
                Testar leitura
              </Button>
            )}
          </div>
        </form>

        <Card>
          <CardHeader className='pb-3'>
            <CardTitle className='flex items-center gap-2 text-base'>
              <Workflow className='size-4 text-primary' />
              Contratos JSON esperados (Power Automate / API interna)
            </CardTitle>
            <CardDescription>
              A leitura deve devolver demandas <strong>abertas e concluídas</strong>{' '}
              (para alimentar Demandas e Histórico). A conclusão deve validar o{' '}
              <strong>Plan Id</strong> autorizado e ser idempotente caso o card
              já esteja em 100%.
            </CardDescription>
          </CardHeader>
          <CardContent className='grid gap-4 md:grid-cols-2'>
            <div className='space-y-1.5'>
              <p className='text-xs font-semibold text-muted-foreground'>
                Leitura (List tasks + List buckets)
              </p>
              <pre className='overflow-x-auto rounded-md border bg-muted/50 p-3 text-[11px] leading-relaxed'>
                {EXAMPLE_LIST_RESPONSE}
              </pre>
            </div>
            <div className='space-y-1.5'>
              <p className='text-xs font-semibold text-muted-foreground'>
                Conclusão (Update a task → Completed)
              </p>
              <pre className='overflow-x-auto rounded-md border bg-muted/50 p-3 text-[11px] leading-relaxed'>
                {EXAMPLE_COMPLETE_CONTRACT}
              </pre>
            </div>
          </CardContent>
        </Card>
      </div>
    </ContentSection>
  )
}
