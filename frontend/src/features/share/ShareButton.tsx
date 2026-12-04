import { Icon } from '@/components/ui/Icon'
import { useWelcomePending } from '@/features/onboarding/hooks'
import { ShareSheet } from './ShareSheet'
import { useHasShared, useSharePoupi } from './share'

export function ShareButton() {
  const shared = useHasShared()
  const welcomePending = useWelcomePending()
  const { share, sheetOpen, closeSheet } = useSharePoupi()

  return (
    <>
      <button
        type="button"
        onClick={() => void share()}
        aria-label="Indicar o Poupi para amigos"
        data-shine={!shared && !welcomePending ? '' : undefined}
        className={`relative flex h-10 flex-shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-xl px-3 text-[13.5px] ${
          shared
            ? 'border border-border bg-surface font-semibold text-text-2 hover:text-text'
            : 'border border-primary/40 bg-primary-weak font-bold text-primary-strong hover:border-primary'
        }`}
      >
        <Icon name="gift" size={18} />
        <span className="max-[359px]:sr-only">Indicar</span>
      </button>
      {sheetOpen && <ShareSheet onClose={closeSheet} />}
    </>
  )
}
