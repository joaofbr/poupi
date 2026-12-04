import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { DateField } from '@/components/ui/DateField'
import { Icon } from '@/components/ui/Icon'
import { useToast } from '@/components/ui/ToastProvider'
import { getApiErrorMessage } from '@/lib/apiError'
import { formatCents, formatDateShort, formatMoney, parseDigitsToCents, todayIso } from '@/lib/format'
import { billShortLabel } from '../billing'
import type { BillCycle } from '../billing'
import { useRemoveBillPayment, useSaveBillPayment } from '../hooks'
import { cardFinish } from '../palette'
import type { BillPayment, Card } from '../types'

export interface BillToPay {
  card: Card
  cycle: BillCycle
  total: number
  payment: BillPayment | null
}

interface BillPaymentSheetProps {
  bill: BillToPay
  onClose: () => void
}

const LABEL_CLASS = 'mb-1.5 block text-[13px] font-semibold text-text-2'

const toCents = (value: number) => Math.round(value * 100)

export function BillPaymentSheet({ bill, onClose }: BillPaymentSheetProps) {
  const { card, cycle, total, payment } = bill
  const { showToast } = useToast()
  const save = useSaveBillPayment()
  const remove = useRemoveBillPayment()
  const [cents, setCents] = useState(() => toCents(payment?.amount ?? total))
  const [paidOn, setPaidOn] = useState(() => payment?.paidOn ?? todayIso())
  const [amountError, setAmountError] = useState<string | null>(null)
  const [confirmingRemove, setConfirmingRemove] = useState(false)

  const target = { cardId: card.id, month: cycle.month }
  const billName = `fatura de ${billShortLabel(cycle.month)}`
  const missing = toCents(total) - cents

  const submit = () => {
    if (cents <= 0) {
      setAmountError('Informe o valor pago.')
      return
    }
    save.mutate(
      { ...target, input: { paidOn, amount: cents / 100 } },
      {
        onSuccess: () => {
          showToast(payment ? 'Pagamento atualizado' : 'Fatura marcada como paga')
          onClose()
        },
        onError: (error) =>
          showToast(getApiErrorMessage(error, 'Não foi possível salvar o pagamento'), 'warning'),
      },
    )
  }

  const unmark = () =>
    remove.mutate(target, {
      onSuccess: () => {
        showToast('Pagamento desmarcado', 'neutral')
        onClose()
      },
      onError: (error) => {
        setConfirmingRemove(false)
        showToast(getApiErrorMessage(error, 'Não foi possível desmarcar o pagamento'), 'warning')
      },
    })

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay)] sm:items-center sm:p-5"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bill-payment-title"
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[94vh] w-full max-w-[430px] flex-col rounded-t-[26px] bg-surface shadow-card-lg sm:rounded-[26px]"
        >
          <div className="flex items-center justify-between border-b border-border px-5 pb-3 pt-[18px]">
            <h3 id="bill-payment-title" className="text-[17px] font-extrabold tracking-tight">
              {payment ? 'Pagamento da fatura' : 'Marcar fatura como paga'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-2 text-text-2"
            >
              <Icon name="x" size={20} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-4">
            <div className="mb-5 flex items-center gap-3 rounded-xl bg-surface-2 px-3.5 py-3">
              <span
                aria-hidden
                className="h-[26px] w-[40px] flex-shrink-0 rounded-[6px]"
                style={{ background: cardFinish(card.color) }}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">
                  {card.name} · {billName}
                </span>
                <span className="block text-[12.5px] text-text-2">
                  {formatMoney(total)} · vence {formatDateShort(cycle.dueOn)}
                </span>
              </span>
            </div>

            <label htmlFor="payment-amount" className={LABEL_CLASS}>
              Valor pago
            </label>
            <div className="flex h-[46px] items-center gap-1.5 rounded-xl border-[1.5px] border-border-strong bg-surface px-3.5 transition-colors focus-within:border-primary hover:border-text-3">
              <span className="text-[14px] font-semibold text-text-3">R$</span>
              <input
                id="payment-amount"
                inputMode="numeric"
                value={formatCents(cents)}
                onChange={(e) => {
                  setCents(parseDigitsToCents(e.target.value))
                  setAmountError(null)
                }}
                onFocus={(e) => e.target.select()}
                className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-semibold text-text outline-none"
              />
            </div>
            {amountError ? (
              <div className="mt-1.5 text-[12px] font-semibold text-expense">{amountError}</div>
            ) : (
              missing > 0 &&
              cents > 0 && (
                <div className="mt-1.5 text-[12.5px] text-text-2">
                  Pagamento parcial: faltam {formatMoney(missing / 100)} da fatura.
                </div>
              )
            )}

            <label htmlFor="payment-date" className={`${LABEL_CLASS} mt-4`}>
              Pago em
            </label>
            <DateField id="payment-date" value={paidOn} onChange={setPaidOn} />

            <p className="mt-4 text-[12.5px] leading-relaxed text-text-3">
              As compras da fatura já contam como despesa. Marcar como paga não cria um lançamento
              novo.
            </p>

            {payment && (
              <button
                type="button"
                onClick={() => setConfirmingRemove(true)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-[13px] py-2.5 text-[14px] font-semibold text-expense hover:bg-surface-2"
              >
                Desmarcar pagamento
              </button>
            )}
          </div>

          <div className="flex gap-2.5 border-t border-border px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-border-strong py-3.5 text-[14.5px] font-semibold text-text"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={save.isPending}
              className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-[14.5px] font-bold text-primary-fg shadow-card-md disabled:opacity-60"
            >
              {save.isPending && (
                <span className="inline-block h-[18px] w-[18px] animate-spin rounded-full border-[2.5px] border-white/35 border-t-white" />
              )}
              {payment ? 'Salvar' : 'Marcar como paga'}
            </button>
          </div>
        </div>
      </div>

      {confirmingRemove && (
        <ConfirmDialog
          title="Desmarcar pagamento"
          message={`A ${billName} do ${card.name} volta a aparecer como não paga.`}
          confirmLabel="Desmarcar"
          destructive
          busy={remove.isPending}
          onConfirm={unmark}
          onCancel={() => setConfirmingRemove(false)}
        />
      )}
    </>
  )
}
