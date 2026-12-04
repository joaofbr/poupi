import { apiClient } from '@/api/client'
import type { NotificationKind, NotificationPreferences, UnsubscribeTarget } from './types'

export const notificationsApi = {
  async getPreferences(): Promise<NotificationPreferences> {
    const { data } = await apiClient.get<NotificationPreferences>('/notifications/preferences')
    return data
  },

  async setPreference(kind: NotificationKind, enabled: boolean): Promise<NotificationPreferences> {
    const { data } = await apiClient.put<NotificationPreferences>(
      `/notifications/preferences/${kind}`,
      { enabled },
    )
    return data
  },

  async getUnsubscribe(token: string): Promise<UnsubscribeTarget> {
    const { data } = await apiClient.get<UnsubscribeTarget>('/notifications/unsubscribe', {
      params: { token },
    })
    return data
  },

  async setByToken(token: string, enabled: boolean): Promise<UnsubscribeTarget> {
    const path = enabled ? '/notifications/resubscribe' : '/notifications/unsubscribe'
    const { data } = await apiClient.post<UnsubscribeTarget>(path, { token })
    return data
  },
}
