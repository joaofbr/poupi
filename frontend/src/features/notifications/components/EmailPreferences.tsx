import { Icon } from '@/components/ui/Icon'
import type { IconName } from '@/components/ui/Icon'
import { QueryError } from '@/components/ui/QueryError'
import { Skeleton } from '@/components/ui/Skeleton'
import { Switch } from '@/components/ui/Switch'
import { useToast } from '@/components/ui/ToastProvider'
import { getApiErrorMessage } from '@/lib/apiError'
import { PREFERENCE_FIELD, useNotificationPreferences, useSetNotificationPreference } from '../hooks'
import type { NotificationKind } from '../types'

const OPTIONS: { kind: NotificationKind; icon: IconName; title: string; subtitle: string }[] = [
  {
    kind: 'bills',
    icon: 'creditCard',
    title: 'Fatura do cartão',
    subtitle: 'Um dia antes de fechar e 3 dias antes de vencer',
  },
  {
    kind: 'month-recap',
    icon: 'calendar',
    title: 'Resumo do mês',
    subtitle: 'No dia 1, se o mês anterior teve lançamento',
  },
  {
    kind: 'reminder',
    icon: 'bell',
    title: 'Lembrete de lançar',
    subtitle: 'Depois de 5 dias sem lançar, no máximo 1 por semana',
  },
]

export function EmailPreferences({ email }: { email: string }) {
  const { showToast } = useToast()
  const preferences = useNotificationPreferences()
  const setPreference = useSetNotificationPreference()

  const toggle = (kind: NotificationKind, enabled: boolean) =>
    setPreference.mutate(
      { kind, enabled },
      {
        onError: (error) =>
          showToast(getApiErrorMessage(error, 'Não foi possível mudar o aviso'), 'warning'),
      },
    )

  return (
    <section aria-labelledby="email-preferences" className="mt-6">
      <h2 id="email-preferences" className="mb-2 ml-1 text-[13px] font-semibold text-text-2">
        Avisos por e-mail
      </h2>
      <div className="overflow-hidden rounded-[20px] border border-border bg-surface shadow-card">
        {preferences.isError ? (
          <QueryError onRetry={() => void preferences.refetch()} />
        ) : (
          OPTIONS.map((option) => (
            <div
              key={option.kind}
              className="flex items-center gap-3 border-b border-border p-4 last:border-b-0"
            >
              <span className="flex h-[38px] w-[38px] flex-shrink-0 items-center justify-center rounded-[11px] bg-surface-2 text-text-2">
                <Icon name={option.icon} size={19} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[14.5px] font-semibold">{option.title}</div>
                <div className="text-[12.5px] leading-snug text-text-3">{option.subtitle}</div>
              </div>
              {preferences.data ? (
                <Switch
                  label={option.title}
                  checked={preferences.data[PREFERENCE_FIELD[option.kind]]}
                  onChange={(enabled) => toggle(option.kind, enabled)}
                />
              ) : (
                <div className="w-[48px] flex-shrink-0">
                  <Skeleton height={28} />
                </div>
              )}
            </div>
          ))
        )}
      </div>
      <p className="mx-1 mt-2.5 text-[12.5px] leading-normal text-text-3">
        Os avisos vão para {email} e nunca mostram valores.
      </p>
    </section>
  )
}
