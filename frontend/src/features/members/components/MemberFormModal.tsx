import { useState } from 'react'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Icon } from '@/components/ui/Icon'
import type {
  Member,
  MemberInput,
  MemberRole,
} from '@/features/finance/types'

const ROLE_OPTIONS: { value: MemberRole; label: string }[] = [
  { value: 'Member', label: 'Membro' },
  { value: 'Admin', label: 'Admin' },
]

interface MemberFormModalProps {
  editing: Member | null
  lockRole: boolean
  lockEmail: boolean
  isSelf: boolean
  saving: boolean
  resending: boolean
  changingStatus: boolean
  deleting: boolean
  onClose: () => void
  onSubmit: (input: MemberInput) => void
  onResend?: () => void
  onSetActive?: (active: boolean) => void
  onDelete?: () => void
}

const SECONDARY_ACTION_CLASS =
  'flex w-full items-center justify-center gap-2 rounded-[13px] py-2.5 text-[14px] font-semibold hover:bg-surface-2 disabled:opacity-60'

export function MemberFormModal({
  editing,
  lockRole,
  lockEmail,
  isSelf,
  saving,
  resending,
  changingStatus,
  deleting,
  onClose,
  onSubmit,
  onResend,
  onSetActive,
  onDelete,
}: MemberFormModalProps) {
  const [name, setName] = useState(editing?.name ?? '')
  const [email, setEmail] = useState(editing?.email ?? '')
  const [role, setRole] = useState<MemberRole>(editing?.role ?? 'Member')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const [confirming, setConfirming] = useState<'deactivate' | 'delete' | null>(null)

  const declined = editing?.inviteDeclined ?? false
  const personName = editing?.name ?? ''

  const handleSubmit = () => {
    const nextErrors: typeof errors = {}
    if (!name.trim()) nextErrors.name = 'Informe o nome.'
    if (!email.includes('@')) nextErrors.email = 'E-mail inválido.'
    if (nextErrors.name || nextErrors.email) {
      setErrors(nextErrors)
      return
    }
    onSubmit({ name: name.trim(), email: email.trim(), role })
  }

  const actions = (
    <>
      {onResend && (
        <button
          type="button"
          onClick={onResend}
          disabled={resending}
          className={`${SECONDARY_ACTION_CLASS} text-text-2`}
        >
          <Icon name="mail" size={16} />
          {resending ? 'Enviando...' : 'Reenviar convite'}
        </button>
      )}
      {onSetActive && editing && (
        <button
          type="button"
          onClick={() => (editing.active ? setConfirming('deactivate') : onSetActive(true))}
          disabled={changingStatus}
          className={`${SECONDARY_ACTION_CLASS} ${editing.active ? 'text-expense' : 'text-primary'}`}
        >
          {changingStatus
            ? 'Aguarde...'
            : editing.active
              ? 'Desativar integrante'
              : 'Reativar integrante'}
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={() => setConfirming('delete')}
          disabled={deleting}
          className={`${SECONDARY_ACTION_CLASS} text-expense`}
        >
          {deleting ? 'Excluindo...' : 'Excluir integrante'}
        </button>
      )}
    </>
  )
  const hasActions = Boolean(onResend || onSetActive || onDelete)

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-[18px]"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="member-form-title"
          onClick={(e) => e.stopPropagation()}
          className="max-h-[94vh] w-full max-w-[420px] overflow-y-auto rounded-[22px] bg-surface shadow-card-lg"
        >
          <div className="flex items-center justify-between border-b border-border px-5 py-[18px]">
            <h3 id="member-form-title" className="text-[17px] font-extrabold tracking-tight">
              {declined ? 'Convite recusado' : editing ? 'Editar integrante' : 'Cadastrar integrante'}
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

          {declined ? (
            <div className="p-5">
              <p className="mb-5 text-[14px] leading-relaxed text-text-2">
                <strong className="text-text">{personName}</strong> recusou o convite. O nome continua só no
                histórico de lançamentos e não pode ser editado nem reativado.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-[13px] border border-border-strong py-[13px] text-[14.5px] font-semibold text-text"
              >
                Fechar
              </button>
              {hasActions && <div className="mt-3">{actions}</div>}
            </div>
          ) : (
            <div className="p-5">
              <label htmlFor="member-name" className="mb-1.5 block text-[13px] font-semibold text-text-2">
                Nome completo
              </label>
              <input
                id="member-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setErrors((prev) => ({ ...prev, name: undefined }))
                }}
                placeholder="Ex: Maria Souza"
                className="w-full rounded-xl border-[1.5px] border-border-strong bg-surface px-3 py-[11px] text-[14.5px] text-text outline-none focus:border-primary"
              />
              {errors.name && (
                <div className="mt-1.5 text-[12px] font-semibold text-expense">
                  {errors.name}
                </div>
              )}

              <label htmlFor="member-email" className="mb-1.5 mt-3.5 block text-[13px] font-semibold text-text-2">
                E-mail
              </label>
              <input
                id="member-email"
                type="email"
                autoComplete="email"
                value={email}
                readOnly={lockEmail}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setErrors((prev) => ({ ...prev, email: undefined }))
                }}
                placeholder="maria@email.com"
                className="w-full rounded-xl border-[1.5px] border-border-strong bg-surface px-3 py-[11px] text-[14.5px] text-text outline-none read-only:bg-surface-2 read-only:text-text-2 focus:border-primary"
              />
              {lockEmail && (
                <p className="mt-1.5 text-[12px] leading-relaxed text-text-3">
                  {isSelf
                    ? 'Para trocar o seu e-mail, use o Perfil.'
                    : 'Esta pessoa já ativou a conta, então só ela pode trocar o próprio e-mail.'}
                </p>
              )}
              {errors.email && (
                <div className="mt-1.5 text-[12px] font-semibold text-expense">
                  {errors.email}
                </div>
              )}

              <div id="member-role-label" className="mb-2 mt-3.5 block text-[13px] font-semibold text-text-2">
                Papel
              </div>
              <div
                role="group"
                aria-labelledby="member-role-label"
                className={`flex gap-1.5 rounded-xl bg-surface-2 p-[5px] ${lockRole ? 'mb-2' : 'mb-6'}`}
              >
                {ROLE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    disabled={lockRole}
                    aria-pressed={role === option.value}
                    onClick={() => setRole(option.value)}
                    className={`flex-1 rounded-[9px] py-[9px] text-[13.5px] disabled:cursor-not-allowed ${
                      role === option.value
                        ? 'bg-surface font-semibold text-text shadow-card'
                        : 'font-medium text-text-2 disabled:opacity-50'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {lockRole && (
                <p className="mb-6 text-[12px] leading-relaxed text-text-3">
                  Você não pode alterar o próprio papel. Peça a outro administrador.
                </p>
              )}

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

              {hasActions && <div className="mt-3 flex flex-col">{actions}</div>}
            </div>
          )}
        </div>
      </div>

      {confirming === 'deactivate' && onSetActive && (
        <ConfirmDialog
          title="Desativar integrante"
          message={`${personName} perde o acesso ao painel. Os lançamentos continuam no histórico, e você pode reativar quando quiser.`}
          confirmLabel="Desativar"
          destructive
          onConfirm={() => {
            setConfirming(null)
            onSetActive(false)
          }}
          onCancel={() => setConfirming(null)}
        />
      )}

      {confirming === 'delete' && onDelete && (
        <ConfirmDialog
          title="Excluir integrante"
          message={`${personName} perde o acesso e é removido de vez. Quem já tem lançamentos não pode ser excluído; nesse caso, desative.`}
          confirmLabel="Excluir"
          destructive
          onConfirm={() => {
            setConfirming(null)
            onDelete()
          }}
          onCancel={() => setConfirming(null)}
        />
      )}
    </>
  )
}
