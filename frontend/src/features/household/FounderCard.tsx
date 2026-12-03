import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/features/auth/useAuth'
import { useHousehold } from '@/features/finance/hooks'
import { useOnboarding } from '@/features/onboarding/hooks'
import { formatPrice } from '@/lib/format'
import { addToLocalList, readLocalList } from '@/lib/localPrefs'

const DISMISSED_KEY = 'poupi.dismissed-founder-card'

export function FounderCard() {
  const { user } = useAuth()
  const founder = useHousehold().data?.founder
  const onboarding = useOnboarding().data
  const [dismissed, setDismissed] = useState(() =>
    readLocalList(DISMISSED_KEY).includes(user?.id ?? ''),
  )

  if (!founder || !user || user.role === 'Member' || dismissed) return null
  if (!onboarding || onboarding.checklist.length > 0 || onboarding.familyGuide.length > 0) {
    return null
  }

  const dismiss = () => {
    addToLocalList(DISMISSED_KEY, user.id)
    setDismissed(true)
  }

  return (
    <section
      aria-labelledby="founder-title"
      className="mb-[18px] flex gap-3.5 rounded-2xl border border-primary/40 bg-primary-weak p-5"
    >
      <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg">
        <Icon name="star" size={20} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="founder-title" className="text-[15px] font-bold">
          Sua conta é fundadora do Poupi
        </h2>
        <p className="mt-1 text-[13.5px] leading-relaxed text-text-2">
          Por estar no beta, ela garante o preço de fundador para sempre:{' '}
          <strong className="font-semibold text-text">{formatPrice(founder.individual)} por mês</strong>{' '}
          no individual ou{' '}
          <strong className="font-semibold text-text">{formatPrice(founder.family)}</strong> no
          família, mesmo que você cancele e volte depois. Até a cobrança começar, tudo continua grátis,
          e avisamos antes.
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="mt-3 rounded-lg bg-primary px-3.5 py-2 text-[13px] font-bold text-primary-fg"
        >
          Entendi
        </button>
      </div>
    </section>
  )
}

export function FounderBadge() {
  const { user } = useAuth()
  const founder = useHousehold().data?.founder
  if (!founder || !user || user.role === 'Member') return null

  return (
    <div className="mb-4 flex items-center gap-3 rounded-[20px] border border-primary/40 bg-primary-weak p-4">
      <span className="flex h-[38px] w-[38px] flex-shrink-0 items-center justify-center rounded-[11px] bg-primary text-primary-fg">
        <Icon name="star" size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[14.5px] font-semibold text-text">Preço de fundador garantido</div>
        <div className="text-[12.5px] leading-snug text-text-2">
          {formatPrice(founder.individual)} por mês no individual ou {formatPrice(founder.family)} no
          família, para sempre, mesmo que você cancele e volte. Até a cobrança começar, é grátis.
        </div>
      </div>
    </div>
  )
}
