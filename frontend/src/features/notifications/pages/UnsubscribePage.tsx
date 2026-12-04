import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import type { IconName } from '@/components/ui/Icon'
import { Logo } from '@/components/ui/Logo'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/ToastProvider'
import { getApiErrorMessage } from '@/lib/apiError'
import { useSetByToken, useUnsubscribeTarget } from '../hooks'
import type { NotificationKind } from '../types'

const COPY: Record<NotificationKind, { name: string; ask: string; done: string; icon: IconName }> = {
  bills: {
    name: 'o aviso de fatura',
    ask: 'Parar o aviso de fatura?',
    done: 'Pronto, aviso de fatura desligado',
    icon: 'creditCard',
  },
  'month-recap': {
    name: 'o resumo do mês',
    ask: 'Parar o resumo do mês?',
    done: 'Pronto, resumo do mês desligado',
    icon: 'calendar',
  },
  reminder: {
    name: 'o lembrete de lançar',
    ask: 'Parar o lembrete de lançar?',
    done: 'Pronto, lembrete desligado',
    icon: 'bell',
  },
}

const INVALID_LINK = 'Este link não vale mais. Para mudar os avisos, entre no Poupi e abra o Perfil.'

export function UnsubscribePage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { showToast } = useToast()
  const target = useUnsubscribeTarget(token)
  const change = useSetByToken(token)

  const set = (enabled: boolean) =>
    change.mutate(enabled, {
      onSuccess: () => {
        if (enabled) showToast('Aviso ligado de novo')
      },
      onError: (error) =>
        showToast(
          getApiErrorMessage(
            error,
            enabled ? 'Não foi possível ligar o aviso de novo' : 'Não foi possível desligar o aviso',
          ),
          'warning',
        ),
    })

  return (
    <div className="min-h-dvh bg-bg px-5 py-6">
      <div className="mx-auto flex max-w-[440px] flex-col gap-8">
        <Logo size={36} />

        <div className="flex flex-col gap-4 rounded-[20px] border border-border bg-surface p-6 shadow-card">
          {!token || target.isError ? (
            <>
              <Bubble icon="alert" />
              <h1 className="text-[22px] font-extrabold leading-tight tracking-tight">Link inválido</h1>
              <p className="text-[14.5px] leading-relaxed text-text-2">
                {token ? getApiErrorMessage(target.error, INVALID_LINK) : INVALID_LINK}
              </p>
            </>
          ) : !target.data ? (
            <>
              <Skeleton height={48} />
              <Skeleton height={28} />
              <Skeleton height={60} />
            </>
          ) : target.data.enabled ? (
            <>
              <Bubble icon={COPY[target.data.kind].icon} />
              <h1 className="text-[22px] font-extrabold leading-tight tracking-tight">
                {COPY[target.data.kind].ask}
              </h1>
              <p className="text-[14.5px] leading-relaxed text-text-2">
                O e-mail {target.data.email} deixa de receber {COPY[target.data.kind].name}. Os
                outros avisos continuam como estão.
              </p>
              <Button
                type="button"
                variant="strong"
                fullWidth
                loading={change.isPending}
                onClick={() => set(false)}
              >
                Parar de receber
              </Button>
            </>
          ) : (
            <>
              <Bubble icon="checkCircle" />
              <h1 className="text-[22px] font-extrabold leading-tight tracking-tight">
                {COPY[target.data.kind].done}
              </h1>
              <p className="text-[14.5px] leading-relaxed text-text-2">
                Você não vai mais receber {COPY[target.data.kind].name}. Mudou de ideia? É só
                desfazer.
              </p>
              <Button
                type="button"
                variant="secondary"
                fullWidth
                loading={change.isPending}
                onClick={() => set(true)}
              >
                Desfazer
              </Button>
            </>
          )}

          <div className="flex flex-col items-center gap-0.5">
            <Link
              to="/profile"
              className="px-2 pb-0.5 pt-2.5 text-[14px] font-semibold text-primary hover:underline"
            >
              Gerenciar todos os avisos
            </Link>
            <span className="text-[12.5px] text-text-3">Pede para entrar na conta.</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Bubble({ icon }: { icon: IconName }) {
  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-primary-weak text-primary">
      <Icon name={icon} size={24} />
    </span>
  )
}
