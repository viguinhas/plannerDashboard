import { createFileRoute } from '@tanstack/react-router'
import { SettingsAutomate } from '@/features/settings/automate'

export const Route = createFileRoute('/_authenticated/settings/')({
  component: SettingsAutomate,
})
