import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/ToastProvider'
import { SHARE_MESSAGE, SHARE_TEXT, SHARE_URL, markShared, whatsappLink } from './share'

export function ShareSheet({ onClose }: { onClose: () => void }) {
  const { showToast } = useToast()

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  const sendWhatsapp = () => {
    window.open(whatsappLink(), '_blank', 'noopener,noreferrer')
    markShared()
    onClose()
  }

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(SHARE_MESSAGE)
      markShared()
      showToast('Mensagem copiada. É só colar na conversa.')
      onClose()
    } catch {
      showToast(`Não foi possível copiar. O endereço é ${SHARE_URL}`, 'warning')
    }
  }

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay)] sm:items-center sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-[440px] rounded-t-[26px] bg-surface px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-6 shadow-card-lg sm:rounded-[26px]"
      >
        <div className="mb-5 flex items-center gap-3.5">
          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-primary-weak text-primary">
            <Icon name="gift" size={24} />
          </span>
          <div className="min-w-0">
            <h3 id="share-title" className="text-[17px] font-extrabold tracking-tight">
              Indique o Poupi
            </h3>
            <p className="mt-0.5 text-[13px] text-text-2">
              Mande para quem também quer organizar as contas.
            </p>
          </div>
        </div>

        <div className="mb-5 rounded-2xl rounded-bl-md bg-surface-2 px-4 py-3 text-[14px] leading-relaxed text-text">
          {SHARE_TEXT}{' '}
          <span className="break-all font-semibold text-primary">{SHARE_URL}</span>
        </div>

        <button
          type="button"
          onClick={sendWhatsapp}
          className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-[14.5px] font-bold text-primary-fg"
        >
          <Icon name="message" size={18} />
          Enviar no WhatsApp
        </button>
        <button
          type="button"
          onClick={() => void copyMessage()}
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-border-strong py-3 text-[14.5px] font-semibold text-text hover:bg-surface-2"
        >
          <Icon name="copy" size={18} />
          Copiar mensagem
        </button>

        <p className="mb-3 text-[12.5px] leading-relaxed text-text-3">
          O Poupi está em beta fechado: quem receber pede acesso pelo site e entra assim que for
          aprovado.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-xl py-3 text-[14px] font-semibold text-text-2 hover:bg-surface-2"
        >
          Fechar
        </button>
      </div>
    </div>,
    document.body,
  )
}
