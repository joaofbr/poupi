import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notificationsApi } from './api'
import type { NotificationKind, NotificationPreferences, UnsubscribeTarget } from './types'

const PREFERENCES_KEY = ['notification-preferences'] as const

export const PREFERENCE_FIELD: Record<NotificationKind, keyof NotificationPreferences> = {
  bills: 'bills',
  'month-recap': 'monthRecap',
  reminder: 'reminder',
}

export function useNotificationPreferences() {
  return useQuery<NotificationPreferences>({
    queryKey: PREFERENCES_KEY,
    queryFn: () => notificationsApi.getPreferences(),
  })
}

export function useSetNotificationPreference() {
  const queryClient = useQueryClient()
  const setField = (kind: NotificationKind, enabled: boolean) =>
    queryClient.setQueryData<NotificationPreferences>(PREFERENCES_KEY, (current) =>
      current ? { ...current, [PREFERENCE_FIELD[kind]]: enabled } : current,
    )

  return useMutation({
    mutationFn: ({ kind, enabled }: { kind: NotificationKind; enabled: boolean }) =>
      notificationsApi.setPreference(kind, enabled),
    onMutate: ({ kind, enabled }) => setField(kind, enabled),
    onError: (_error, { kind, enabled }) => setField(kind, !enabled),
    onSuccess: (saved, { kind }) => setField(kind, saved[PREFERENCE_FIELD[kind]]),
  })
}

export function useUnsubscribeTarget(token: string) {
  return useQuery<UnsubscribeTarget>({
    queryKey: ['unsubscribe', token],
    queryFn: () => notificationsApi.getUnsubscribe(token),
    enabled: token.length > 0,
    retry: false,
  })
}

export function useSetByToken(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) => notificationsApi.setByToken(token, enabled),
    onSuccess: (target) => queryClient.setQueryData(['unsubscribe', token], target),
  })
}
