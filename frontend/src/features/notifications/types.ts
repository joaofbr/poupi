export type NotificationKind = 'bills' | 'month-recap' | 'reminder'

export interface NotificationPreferences {
  bills: boolean
  monthRecap: boolean
  reminder: boolean
}

export interface UnsubscribeTarget {
  kind: NotificationKind
  email: string
  enabled: boolean
}
