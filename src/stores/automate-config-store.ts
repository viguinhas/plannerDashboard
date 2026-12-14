import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type DataSourceMode = 'demo' | 'api' | 'automate'
export type ListHttpMethod = 'GET' | 'POST'

export interface AutomateConfigState {
  mode: DataSourceMode
  boardName: string
  /**
   * Internal authenticated API base URL (recommended when the browser
   * cannot call an Entra ID-protected Power Automate trigger directly).
   * Expected endpoints:
   *   GET  {apiBaseUrl}/tasks
   *   POST {apiBaseUrl}/tasks/{taskId}/complete
   *   GET  {apiBaseUrl}/history
   */
  apiBaseUrl: string
  /**
   * Optional direct Power Automate HTTP URLs (used only when mode === 'automate'
   * and an authenticated trigger or private gateway is available).
   */
  listTasksUrl: string
  listMethod: ListHttpMethod
  completeTaskUrl: string
  historyUrl: string
  usePlainTextPost: boolean
  autoRefreshSeconds: number
  /**
   * Demo-only toggle to validate error handling on the "Concluir" action.
   */
  simulateCompleteError: boolean
  setConfig: (
    partial: Partial<Omit<AutomateConfigState, 'setConfig' | 'resetConfig'>>
  ) => void
  resetConfig: () => void
}

const envMode = import.meta.env.VITE_DATA_MODE as DataSourceMode | undefined
const envApiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''
const envListUrl = (import.meta.env.VITE_AUTOMATE_LIST_URL as string | undefined) ?? ''
const envCompleteUrl = (import.meta.env.VITE_AUTOMATE_COMPLETE_URL as string | undefined) ?? ''
const envHistoryUrl = (import.meta.env.VITE_AUTOMATE_HISTORY_URL as string | undefined) ?? ''
const envBoardName =
  (import.meta.env.VITE_PLANNER_BOARD_NAME as string | undefined) ??
  'Board Operacional SEB'

function resolveInitialMode(): DataSourceMode {
  if (envMode === 'api' || envMode === 'automate' || envMode === 'demo') {
    return envMode
  }
  if (envApiBaseUrl) return 'api'
  if (envListUrl) return 'automate'
  return 'demo'
}

const defaultConfig = {
  mode: resolveInitialMode(),
  boardName: envBoardName,
  apiBaseUrl: envApiBaseUrl,
  listTasksUrl: envListUrl,
  listMethod: 'POST' as ListHttpMethod,
  completeTaskUrl: envCompleteUrl,
  historyUrl: envHistoryUrl,
  usePlainTextPost: true,
  autoRefreshSeconds: 0,
  simulateCompleteError: false,
}

export const useAutomateConfigStore = create<AutomateConfigState>()(
  persist(
    (set) => ({
      ...defaultConfig,
      setConfig: (partial) => set((state) => ({ ...state, ...partial })),
      resetConfig: () => set({ ...defaultConfig }),
    }),
    {
      name: 'planner-seb-automate-config-v2',
    }
  )
)
