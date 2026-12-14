import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { type Task } from '@/features/tasks/data/schema'
import {
  completePlannerTask,
  fetchPlannerBoard,
  fetchPlannerHistory,
  resetDemoTasks,
} from '@/services/planner-automate'
import { useAutomateConfigStore } from '@/stores/automate-config-store'

export const PLANNER_BOARD_QUERY_KEY = ['planner', 'board'] as const
export const PLANNER_HISTORY_QUERY_KEY = ['planner', 'history'] as const

export function usePlannerBoard() {
  const mode = useAutomateConfigStore((s) => s.mode)
  const apiBaseUrl = useAutomateConfigStore((s) => s.apiBaseUrl)
  const listTasksUrl = useAutomateConfigStore((s) => s.listTasksUrl)
  const listMethod = useAutomateConfigStore((s) => s.listMethod)
  const completeTaskUrl = useAutomateConfigStore((s) => s.completeTaskUrl)
  const historyUrl = useAutomateConfigStore((s) => s.historyUrl)
  const usePlainTextPost = useAutomateConfigStore((s) => s.usePlainTextPost)
  const simulateCompleteError = useAutomateConfigStore(
    (s) => s.simulateCompleteError
  )
  const autoRefreshSeconds = useAutomateConfigStore((s) => s.autoRefreshSeconds)

  return useQuery({
    queryKey: [
      ...PLANNER_BOARD_QUERY_KEY,
      mode,
      apiBaseUrl,
      listTasksUrl,
      listMethod,
      completeTaskUrl,
      historyUrl,
      usePlainTextPost,
      simulateCompleteError,
    ],
    queryFn: () =>
      fetchPlannerBoard({
        mode,
        apiBaseUrl,
        listTasksUrl,
        listMethod,
        completeTaskUrl,
        historyUrl,
        usePlainTextPost,
        simulateCompleteError,
      }),
    refetchInterval:
      autoRefreshSeconds > 0 ? autoRefreshSeconds * 1000 : false,
  })
}

export function usePlannerHistory(currentTasks: Task[]) {
  const mode = useAutomateConfigStore((s) => s.mode)
  const apiBaseUrl = useAutomateConfigStore((s) => s.apiBaseUrl)
  const listTasksUrl = useAutomateConfigStore((s) => s.listTasksUrl)
  const listMethod = useAutomateConfigStore((s) => s.listMethod)
  const completeTaskUrl = useAutomateConfigStore((s) => s.completeTaskUrl)
  const historyUrl = useAutomateConfigStore((s) => s.historyUrl)
  const usePlainTextPost = useAutomateConfigStore((s) => s.usePlainTextPost)
  const simulateCompleteError = useAutomateConfigStore(
    (s) => s.simulateCompleteError
  )

  return useQuery({
    queryKey: [
      ...PLANNER_HISTORY_QUERY_KEY,
      mode,
      apiBaseUrl,
      listTasksUrl,
      listMethod,
      completeTaskUrl,
      historyUrl,
      usePlainTextPost,
      simulateCompleteError,
      currentTasks,
    ],
    queryFn: () =>
      fetchPlannerHistory(
        {
          mode,
          apiBaseUrl,
          listTasksUrl,
          listMethod,
          completeTaskUrl,
          historyUrl,
          usePlainTextPost,
          simulateCompleteError,
        },
        currentTasks
      ),
    enabled: currentTasks.length > 0 || mode !== 'demo',
  })
}

export function useCompletePlannerTask() {
  const config = useAutomateConfigStore()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (task: Task) => completePlannerTask(config, task),
    onSuccess: (updatedTask) => {
      // Update screen ONLY after Planner confirmation resolves
      queryClient.setQueriesData<{
        tasks: Task[]
        source: 'demo' | 'api' | 'automate'
        syncedAt: string
      }>({ queryKey: PLANNER_BOARD_QUERY_KEY }, (old) => {
        if (!old) return old
        return {
          ...old,
          tasks: old.tasks.map((t) =>
            t.id === updatedTask.id ? updatedTask : t
          ),
          syncedAt: new Date().toISOString(),
        }
      })

      queryClient.invalidateQueries({ queryKey: PLANNER_HISTORY_QUERY_KEY })

      toast.success(`Demanda "${updatedTask.title}" concluída`, {
        description:
          config.mode === 'demo'
            ? 'Conclusão confirmada no modo demonstração.'
            : 'Conclusão confirmada no Microsoft Planner (100%).',
      })
    },
    onError: (error, task) => {
      const message =
        error instanceof Error
          ? error.message
          : 'Não foi possível concluir a demanda no Microsoft Planner.'
      toast.error(`Erro ao concluir "${task.title}"`, {
        description: message,
      })
    },
  })
}

export function useResetDemoBoard() {
  const queryClient = useQueryClient()
  return () => {
    const fresh = resetDemoTasks()
    queryClient.setQueriesData(
      { queryKey: PLANNER_BOARD_QUERY_KEY },
      {
        tasks: fresh,
        source: 'demo',
        syncedAt: new Date().toISOString(),
      }
    )
    queryClient.invalidateQueries({ queryKey: PLANNER_HISTORY_QUERY_KEY })
    toast.success('Dados de demonstração restaurados')
  }
}
