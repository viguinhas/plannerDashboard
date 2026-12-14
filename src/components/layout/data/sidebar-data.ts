import {
  BarChart3,
  CalendarCheck2,
  KanbanSquare,
  Palette,
  Workflow,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: 'Equipe SEB',
    email: 'operacoes@seb.com.br',
    avatar: '/avatars/shadcn.jpg',
  },
  teams: [
    {
      name: 'Planner SEB',
      logo: KanbanSquare,
      plan: 'Power Automate',
    },
  ],
  navGroups: [
    {
      title: 'Microsoft Planner',
      items: [
        {
          title: 'Demandas',
          url: '/tasks',
          icon: CalendarCheck2,
        },
        {
          title: 'Histórico & SLA',
          url: '/',
          icon: BarChart3,
        },
      ],
    },
    {
      title: 'Configuração',
      items: [
        {
          title: 'Integração',
          url: '/settings',
          icon: Workflow,
        },
        {
          title: 'Aparência',
          url: '/settings/appearance',
          icon: Palette,
        },
      ],
    },
  ],
}
