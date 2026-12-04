import { useState } from 'react'
import { DateField } from '@/components/ui/DateField'
import { Icon } from '@/components/ui/Icon'
import { Select } from '@/components/ui/Select'
import { formatCents, hexToRgba } from '@/lib/format'
import { billDates, billLabel, monthOfIso, referenceMonth } from '@/features/cards/billing'
import type { Card } from '@/features/cards/types'
import { AmountInput } from './AmountInput'
import type { TransactionEntry } from '../transactionEntries'
import type {
  Category,
  Member,
  SeriesKind,
  TransactionDraft,
  TransactionInput,
  TransactionType,
} from '../types'

interface TransactionFormSheetProps {
  editing: TransactionEntry | null
  draft: TransactionDraft | null
  defaultDate: string
  categories: Category[]
  members: Member[]
  cards: Card[]
  defaultCardId: string
  hasFamily: boolean
  currentUserId: string
  saving: boolean
  onClose: () => void
  onDelete?: () => void
  onSubmit: (input: TransactionInput) => void
}

const REPEAT_OPTIONS = [
  2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 18, 24, 36, 48, 60,
]

export function TransactionFormSheet({
  editing,
  draft,
  defaultDate,
  categories,
  members,
  cards,
  defaultCardId,
  hasFamily,
  currentUserId,
  saving,
  onClose,
  onDelete,
  onSubmit,
}: TransactionFormSheetProps) {
  const original = editing?.transaction
  const draftRepeats = draft !== null && draft.repeatMode !== null && draft.repeat > 1
  const [type, setType] = useState<TransactionType>(
    original?.type ?? draft?.type ?? 'expense',
  )
  const [cents, setCents] = useState(() => {
    if (editing) return Math.round(editing.total * 100)
    return draft?.amount ? Math.round(draft.amount * 100) : 0
  })
  const [categoryId, setCategoryId] = useState(
    original?.categoryId ?? draft?.categoryId ?? '',
  )
  const [date, setDate] = useState(original?.date ?? draft?.date ?? defaultDate)
  const [memberIds, setMemberIds] = useState<string[]>(() => {
    if (editing) return editing.memberIds
    if (draft && draft.memberIds.length > 0) return draft.memberIds
    return currentUserId ? [currentUserId] : []
  })
  const [membersTouched, setMembersTouched] = useState(draft !== null)
  const [cardId, setCardId] = useState(() => {
    if (original) return original.cardId ?? ''
    return draft ? (draft.cardId ?? '') : defaultCardId
  })
  const [description, setDescription] = useState(
    original?.description ?? draft?.description ?? '',
  )
  const [repeatMode, setRepeatMode] = useState<SeriesKind | 'none'>(
    draftRepeats ? (draft.repeatMode ?? 'none') : 'none',
  )
  const [repeat, setRepeat] = useState(draftRepeats ? draft.repeat : 12)
  const repeatOptions = REPEAT_OPTIONS.includes(repeat)
    ? REPEAT_OPTIONS
    : [...REPEAT_OPTIONS, repeat].sort((a, b) => a - b)
  const [errors, setErrors] = useState<{
    amount?: string
    category?: string
    members?: string
  }>({})

  const availableCategories = categories.filter(
    (c) => c.active && (c.kind === type || c.kind === 'both'),
  )

  const activeMembers = members.filter((m) => m.active || memberIds.includes(m.id))
  const showMembers = hasFamily && activeMembers.length > 1
  const sharing = memberIds.length > 1

  const toggleMember = (id: string) => {
    setErrors((e) => ({ ...e, members: undefined }))
    setMembersTouched(true)
    setMemberIds((current) =>
      current.includes(id)
        ? current.filter((m) => m !== id)
        : [...current, id],
    )
  }

  const canRepeat = !editing
  const repeating = canRepeat && repeatMode !== 'none'
  const splitting = repeating && repeatMode === 'installment'

  const paymentCards = cards.filter((c) => c.active || c.id === original?.cardId)
  const showPayment = type === 'expense' && paymentCards.length > 0
  const selectedCard =
    type === 'expense' ? (paymentCards.find((c) => c.id === cardId) ?? null) : null

  const choosePayment = (nextCardId: string) => {
    setCardId(nextCardId)
    const owner = cards.find((c) => c.id === nextCardId)?.ownerId
    const ownerActive = members.some((m) => m.id === owner && m.active)
    if (!editing && showMembers && !membersTouched && owner && ownerActive) {
      setMemberIds([owner])
      setErrors((e) => ({ ...e, members: undefined }))
    }
  }

  const changeType = (next: TransactionType) => {
    setType(next)
    setCategoryId('')
    if (next === 'income') {
      setCardId('')
      if (repeatMode === 'installment') setRepeatMode('none')
    }
    setErrors((e) => ({ ...e, category: undefined }))
  }

  const handleSubmit = () => {
    const nextErrors: typeof errors = {}
    if (cents <= 0) nextErrors.amount = 'Informe um valor maior que zero.'
    if (!categoryId) nextErrors.category = 'Selecione uma categoria.'
    if (memberIds.length === 0) {
      nextErrors.members = 'Selecione ao menos um integrante.'
    }
    if (nextErrors.amount || nextErrors.category || nextErrors.members) {
      setErrors(nextErrors)
      return
    }
    const category = categories.find((c) => c.id === categoryId)
    onSubmit({
      type,
      amount: cents / 100,
      date,
      categoryId,
      memberIds,
      description: description.trim() || category?.name || 'Lançamento',
      repeat: repeating ? repeat : 1,
      repeatMode: repeating ? repeatMode : undefined,
      cardId: type === 'expense' && cardId ? cardId : null,
    })
  }

  const billHint = (() => {
    if (!selectedCard || !date) return null
    const unchanged =
      original && original.cardId === selectedCard.id && original.date === date
    const reference = unchanged
      ? monthOfIso(original.referenceMonth)
      : referenceMonth(
          selectedCard,
          date,
          original?.seriesKind ?? null,
          original?.seriesIndex ?? null,
        )
    const { due } = billDates(selectedCard, reference)
    const lead = splitting ? 'A 1ª parcela entra na fatura de' : 'Entra na fatura de'
    return { lead, bill: billLabel(reference), due }
  })()

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay)] sm:items-center sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-form-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[94vh] w-full max-w-[460px] overflow-y-auto rounded-t-[26px] bg-surface shadow-card-lg sm:rounded-[26px]"
      >
        <div className="sticky top-0 z-[2] flex items-center justify-between border-b border-border bg-surface px-5 pb-3 pt-[18px]">
          <h3 id="transaction-form-title" className="text-[17px] font-extrabold tracking-tight">
            {editing ? 'Editar lançamento' : 'Novo lançamento'}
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

        <div className="px-5 pb-5 pt-[18px]">
          <div className="mb-5 flex gap-2.5">
            <TypeButton
              label="Receita"
              tone="income"
              active={type === 'income'}
              disabled={original?.seriesKind === 'installment'}
              onClick={() => changeType('income')}
            />
            <TypeButton
              label="Despesa"
              tone="expense"
              active={type === 'expense'}
              onClick={() => changeType('expense')}
            />
          </div>

          <AmountInput
            type={type}
            cents={cents}
            onChange={(value) => {
              setCents(value)
              setErrors((e) => ({ ...e, amount: undefined }))
            }}
          />
          {errors.amount && (
            <div className="mb-2 mt-1.5 text-center text-[12.5px] font-semibold text-expense">
              {errors.amount}
            </div>
          )}
          {cents > 0 && (repeating || sharing) && (
            <div className="mt-1.5 text-center text-[12.5px] font-semibold text-text-2">
              {splitting
                ? `${repeat}x de R$ ${formatCents(Math.round(cents / repeat / memberIds.length))}`
                : repeating
                  ? `R$ ${formatCents(Math.round(cents / memberIds.length))} por mês, durante ${repeat} meses`
                  : `R$ ${formatCents(Math.round(cents / memberIds.length))} para cada`}
              {sharing && splitting && ' para cada'}
            </div>
          )}

          {showMembers && (
            <>
              <label className="mb-2 mt-4 block text-[13px] font-semibold text-text-2">
                De quem é
              </label>
              <div className="flex flex-wrap gap-2">
                {activeMembers.map((member) => {
                  const selected = memberIds.includes(member.id)
                  return (
                    <button
                      key={member.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleMember(member.id)}
                      className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-semibold"
                      style={{
                        borderColor: selected
                          ? member.color
                          : 'var(--border-strong)',
                        background: selected
                          ? hexToRgba(member.color, 0.14)
                          : 'transparent',
                        color: selected ? member.color : 'var(--text2)',
                      }}
                    >
                      {member.id === currentUserId ? 'Eu' : member.name}
                    </button>
                  )
                })}
              </div>
              {errors.members && (
                <div className="mt-2 text-[12.5px] font-semibold text-expense">
                  {errors.members}
                </div>
              )}
              {sharing && (
                <p className="mt-2 text-[12px] leading-relaxed text-text-3">
                  O valor será dividido igualmente entre os {memberIds.length}{' '}
                  selecionados.
                </p>
              )}
            </>
          )}

          <label className="mb-2 mt-4 block text-[13px] font-semibold text-text-2">
            Categoria
          </label>
          <div className="flex flex-wrap gap-2">
            {availableCategories.map((category) => {
              const selected = category.id === categoryId
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => {
                    setCategoryId(category.id)
                    setErrors((e) => ({ ...e, category: undefined }))
                  }}
                  className="flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-semibold"
                  style={{
                    borderColor: selected ? category.color : 'var(--border-strong)',
                    background: selected
                      ? hexToRgba(category.color, 0.14)
                      : 'transparent',
                    color: selected ? category.color : 'var(--text2)',
                  }}
                >
                  <Icon name={category.icon} size={16} />
                  {category.name}
                </button>
              )
            })}
          </div>
          {errors.category && (
            <div className="mt-2 text-[12.5px] font-semibold text-expense">
              {errors.category}
            </div>
          )}

          {showPayment && (
            <>
              <label
                htmlFor="payment"
                className="mb-1.5 mt-4 block text-[13px] font-semibold text-text-2"
              >
                Pagamento
              </label>
              <Select
                id="payment"
                value={selectedCard?.id ?? ''}
                onChange={(e) => choosePayment(e.target.value)}
              >
                <option value="">À vista (Pix, débito, dinheiro)</option>
                {paymentCards.map((card) => (
                  <option key={card.id} value={card.id}>
                    Cartão {card.name}
                    {card.active ? '' : ' (arquivado)'}
                  </option>
                ))}
              </Select>
            </>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <div className="order-1 min-w-0 flex-1">
              <label
                htmlFor="date"
                className="mb-1.5 block text-[13px] font-semibold text-text-2"
              >
                {selectedCard ? 'Data da compra' : 'Data'}
              </label>
              <DateField id="date" value={date} onChange={setDate} />
            </div>
            {canRepeat && (
              <div className="order-3 min-w-0 flex-1 sm:order-2">
                <label
                  htmlFor="repeatMode"
                  className="mb-1.5 block text-[13px] font-semibold text-text-2"
                >
                  Repetição
                </label>
                <Select
                  id="repeatMode"
                  value={repeatMode}
                  onChange={(e) =>
                    setRepeatMode(e.target.value as SeriesKind | 'none')
                  }
                >
                  <option value="none">Não repete</option>
                  <option value="fixed">Fixo mensal</option>
                  {type === 'expense' && (
                    <option value="installment">Parcelado</option>
                  )}
                </Select>
              </div>
            )}
            {billHint && (
              <p className="order-2 -mt-1 flex items-start gap-1.5 text-[12.5px] leading-relaxed text-text-2 sm:order-3 sm:basis-full">
                <Icon name="creditCard" size={15} className="mt-[2px] flex-shrink-0 text-text-3" />
                <span>
                  {billHint.lead}{' '}
                  <strong className="font-semibold text-text">{billHint.bill}</strong>, que
                  vence em {billHint.due}.
                </span>
              </p>
            )}
          </div>

          {repeating && (
            <div className="mt-3">
              <label
                htmlFor="repeat"
                className="mb-1.5 block text-[13px] font-semibold text-text-2"
              >
                {splitting ? 'Número de parcelas' : 'Por quantos meses'}
              </label>
              <Select
                id="repeat"
                value={repeat}
                onChange={(e) => setRepeat(Number(e.target.value))}
              >
                {repeatOptions.map((count) => (
                  <option key={count} value={count}>
                    {splitting ? `${count}x` : `${count} meses`}
                  </option>
                ))}
              </Select>
              {!splitting && (
                <p className="mt-1.5 text-[12px] leading-relaxed text-text-3">
                  Cria um lançamento por mês com o mesmo valor. Quando acabar,
                  basta cadastrar de novo.
                </p>
              )}
            </div>
          )}

          <label
            htmlFor="description"
            className="mb-1.5 mt-4 block text-[13px] font-semibold text-text-2"
          >
            Descrição
          </label>
          <input
            id="description"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex: Supermercado do mês"
            className="h-[46px] w-full rounded-xl border-[1.5px] border-border-strong bg-surface px-3.5 text-[14px] text-text outline-none transition-colors hover:border-text-3 focus:border-primary"
          />
        </div>

        <div className="sticky bottom-0 z-[2] flex gap-2.5 border-t border-border bg-surface px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5">
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="Excluir lançamento"
              title="Excluir lançamento"
              className="flex w-[50px] flex-shrink-0 items-center justify-center rounded-xl border border-border-strong text-expense hover:bg-expense-bg"
            >
              <Icon name="trash" size={18} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-border-strong py-3.5 text-[14.5px] font-semibold text-text"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-[14.5px] font-bold text-primary-fg shadow-card-md disabled:opacity-60"
          >
            {saving && (
              <span className="inline-block h-[18px] w-[18px] animate-spin rounded-full border-[2.5px] border-white/35 border-t-white" />
            )}
            Salvar
          </button>
        </div>
      </div>
    </div>
  )
}

interface TypeButtonProps {
  label: string
  tone: 'income' | 'expense'
  active: boolean
  disabled?: boolean
  onClick: () => void
}

function TypeButton({
  label,
  tone,
  active,
  disabled = false,
  onClick,
}: TypeButtonProps) {
  const activeClass =
    tone === 'income'
      ? 'border-income bg-income-bg text-income'
      : 'border-expense bg-expense-bg text-expense'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled ? 'Receitas não podem ser parceladas' : undefined}
      className={`flex-1 rounded-xl border py-3 text-[14.5px] font-bold disabled:opacity-50 ${active ? activeClass : 'border-border-strong bg-surface-2 text-text-2'
        }`}
    >
      {label}
    </button>
  )
}
