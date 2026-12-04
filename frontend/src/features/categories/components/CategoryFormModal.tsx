import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import type { IconName } from '@/components/ui/Icon'
import { hexToRgba } from '@/lib/format'
import type {
  Category,
  CategoryInput,
  CategoryKind,
} from '@/features/finance/types'

const COLOR_OPTIONS: { value: string; label: string }[] = [
  { value: '#3987e5', label: 'Azul' },
  { value: '#d95926', label: 'Laranja' },
  { value: '#199e70', label: 'Verde-água' },
  { value: '#c98500', label: 'Mostarda' },
  { value: '#d55181', label: 'Rosa' },
  { value: '#008300', label: 'Verde' },
  { value: '#9085e9', label: 'Lilás' },
  { value: '#e66767', label: 'Coral' },
]

const ICON_OPTIONS: { value: IconName; label: string }[] = [
  { value: 'cart', label: 'Carrinho' },
  { value: 'home', label: 'Casa' },
  { value: 'car', label: 'Carro' },
  { value: 'utensils', label: 'Talheres' },
  { value: 'heart', label: 'Coração' },
  { value: 'cap', label: 'Capelo' },
  { value: 'film', label: 'Filme' },
  { value: 'zap', label: 'Raio' },
  { value: 'wallet', label: 'Carteira' },
  { value: 'laptop', label: 'Notebook' },
  { value: 'trendingUp', label: 'Gráfico subindo' },
  { value: 'tag', label: 'Etiqueta' },
]

const KIND_OPTIONS: { value: CategoryKind; label: string }[] = [
  { value: 'expense', label: 'Despesa' },
  { value: 'income', label: 'Receita' },
  { value: 'both', label: 'Ambos' },
]

interface CategoryFormModalProps {
  editing: Category | null
  saving: boolean
  changingStatus: boolean
  onClose: () => void
  onSubmit: (input: CategoryInput) => void
  onSetActive?: (active: boolean) => void
}

export function CategoryFormModal({
  editing,
  saving,
  changingStatus,
  onClose,
  onSubmit,
  onSetActive,
}: CategoryFormModalProps) {
  const [name, setName] = useState(editing?.name ?? '')
  const [kind, setKind] = useState<CategoryKind>(editing?.kind ?? 'expense')
  const [color, setColor] = useState(editing?.color ?? COLOR_OPTIONS[0].value)
  const [icon, setIcon] = useState<IconName>(editing?.icon ?? 'cart')
  const [nameError, setNameError] = useState<string | null>(null)
  const [confirmingInactivate, setConfirmingInactivate] = useState(false)

  const handleSubmit = () => {
    if (!name.trim()) {
      setNameError('Informe o nome da categoria.')
      return
    }
    onSubmit({ name: name.trim(), kind, color, icon })
  }

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-[18px]"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-form-title"
          onClick={(e) => e.stopPropagation()}
          className="max-h-[94vh] w-full max-w-[430px] overflow-y-auto rounded-[22px] bg-surface shadow-card-lg"
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-[18px]">
            <h3 id="category-form-title" className="text-[17px] font-extrabold tracking-tight">
              {editing ? 'Editar categoria' : 'Nova categoria'}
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

          <div className="p-5">
            <div className="mb-5 flex items-center gap-3.5">
              <div
                className="flex h-[52px] w-[52px] flex-shrink-0 items-center justify-center rounded-[15px]"
                style={{ background: hexToRgba(color, 0.16), color }}
              >
                <Icon name={icon} size={24} />
              </div>
              <div className="flex-1">
                <label htmlFor="category-name" className="mb-1.5 block text-[13px] font-semibold text-text-2">
                  Nome da categoria
                </label>
                <input
                  id="category-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setNameError(null)
                  }}
                  placeholder="Ex: Mercado"
                  className="w-full rounded-xl border-[1.5px] border-border-strong bg-surface px-3 py-[11px] text-[14.5px] text-text outline-none focus:border-primary"
                />
                {nameError && (
                  <div className="mt-1.5 text-[12px] font-semibold text-expense">
                    {nameError}
                  </div>
                )}
              </div>
            </div>

            <div id="category-kind-label" className="mb-2 block text-[13px] font-semibold text-text-2">
              Tipo
            </div>
            <div
              role="group"
              aria-labelledby="category-kind-label"
              className="mb-[18px] flex gap-1.5 rounded-xl bg-surface-2 p-[5px]"
            >
              {KIND_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={kind === option.value}
                  onClick={() => setKind(option.value)}
                  className={`flex-1 rounded-[9px] py-[9px] text-[13.5px] ${
                    kind === option.value
                      ? 'bg-surface font-semibold text-text shadow-card'
                      : 'font-medium text-text-2'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div id="category-color-label" className="mb-2 block text-[13px] font-semibold text-text-2">
              Cor
            </div>
            <div
              role="group"
              aria-labelledby="category-color-label"
              className="mb-[18px] flex flex-wrap gap-2"
            >
              {COLOR_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setColor(option.value)}
                  aria-label={option.label}
                  aria-pressed={color === option.value}
                  className="h-[32px] w-[32px] rounded-[9px] border-2"
                  style={{
                    background: option.value,
                    borderColor: color === option.value ? 'var(--text)' : 'transparent',
                    boxShadow:
                      color === option.value ? '0 0 0 2px var(--surface) inset' : 'none',
                  }}
                />
              ))}
            </div>

            <div id="category-icon-label" className="mb-2 block text-[13px] font-semibold text-text-2">
              Ícone
            </div>
            <div
              role="group"
              aria-labelledby="category-icon-label"
              className="mb-6 flex flex-wrap gap-2"
            >
              {ICON_OPTIONS.map((option) => {
                const selected = icon === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setIcon(option.value)}
                    aria-label={option.label}
                    aria-pressed={selected}
                    className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border-[1.5px]"
                    style={{
                      borderColor: selected ? color : 'var(--border)',
                      background: selected ? hexToRgba(color, 0.12) : 'transparent',
                      color: selected ? color : 'var(--text3)',
                    }}
                  >
                    <Icon name={option.value} size={19} />
                  </button>
                )
              })}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-[13px] border border-border-strong py-[13px] text-[14.5px] font-semibold text-text"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-[13px] bg-primary py-[13px] text-[14.5px] font-bold text-primary-fg disabled:opacity-60"
              >
                {saving && (
                  <span className="inline-block h-[18px] w-[18px] animate-spin rounded-full border-[2.5px] border-white/35 border-t-white" />
                )}
                Salvar
              </button>
            </div>

            {onSetActive && editing && (
              <button
                type="button"
                disabled={changingStatus}
                onClick={() =>
                  editing.active ? setConfirmingInactivate(true) : onSetActive(true)
                }
                className={`mt-3 flex w-full items-center justify-center rounded-[13px] py-2.5 text-[14px] font-semibold hover:bg-surface-2 disabled:opacity-60 ${
                  editing.active ? 'text-expense' : 'text-primary'
                }`}
              >
                {changingStatus
                  ? 'Aguarde...'
                  : editing.active
                    ? 'Inativar categoria'
                    : 'Reativar categoria'}
              </button>
            )}
          </div>
        </div>
      </div>

      {confirmingInactivate && onSetActive && (
        <ConfirmDialog
          title="Inativar categoria"
          message={`${editing?.name ?? 'A categoria'} deixa de aparecer para novos lançamentos. Os lançamentos antigos continuam nela, e você pode reativar quando quiser.`}
          confirmLabel="Inativar"
          destructive
          onConfirm={() => {
            setConfirmingInactivate(false)
            onSetActive(false)
          }}
          onCancel={() => setConfirmingInactivate(false)}
        />
      )}
    </>
  )
}
