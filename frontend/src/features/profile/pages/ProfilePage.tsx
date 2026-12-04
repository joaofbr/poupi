import { useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Avatar } from '@/components/ui/Avatar'
import { Icon } from '@/components/ui/Icon'
import type { IconName } from '@/components/ui/Icon'
import { Switch } from '@/components/ui/Switch'
import { useTheme } from '@/components/theme/ThemeProvider'
import { useToast } from '@/components/ui/ToastProvider'
import { useAuth } from '@/features/auth/useAuth'
import { useAccount } from '@/features/household/useAccount'
import { EmailPreferences } from '@/features/notifications/components/EmailPreferences'
import { ChangePasswordModal } from '../components/ChangePasswordModal'
import { EditProfileModal } from '../components/EditProfileModal'

export function ProfilePage() {
  const account = useAccount()
  const { user, updateUser } = useAuth()
  const queryClient = useQueryClient()
  const { theme, toggleTheme } = useTheme()
  const { showToast } = useToast()
  const [changingPassword, setChangingPassword] = useState(false)
  const [editing, setEditing] = useState(false)
  const dark = theme === 'dark'

  return (
    <div className="max-w-[560px]">
      <div className="mb-4 flex items-center gap-4 rounded-[20px] border border-border bg-surface p-5 shadow-card">
        <Avatar name={account.name || 'Usuário'} color={account.color} size={56} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-bold">
            {account.name || 'Usuário'}
          </div>
          <div className="truncate text-[13px] text-text-2">{account.email}</div>
          {account.label && (
            <div className="mt-0.5 truncate text-[12.5px] text-text-3">
              {account.label}
            </div>
          )}
        </div>
        {user && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex flex-shrink-0 items-center gap-1.5 rounded-[11px] border border-border-strong px-3.5 py-[9px] text-[13px] font-semibold text-text hover:bg-surface-2"
          >
            <Icon name="pencil" size={14} />
            Editar
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-[20px] border border-border bg-surface shadow-card">
        <SettingsRow
          icon={dark ? 'moon' : 'sun'}
          title="Tema escuro"
          subtitle={dark ? 'Ativado' : 'Desativado'}
        >
          <Switch label="Tema escuro" checked={dark} onChange={toggleTheme} />
        </SettingsRow>
        <SettingsRow icon="lock" title="Senha" subtitle="Trocar a senha de acesso">
          <button
            type="button"
            onClick={() => setChangingPassword(true)}
            className="rounded-[11px] border border-border-strong px-3.5 py-[9px] text-[13px] font-semibold text-text hover:bg-surface-2"
          >
            Trocar
          </button>
        </SettingsRow>
      </div>

      <EmailPreferences email={account.email} />

      {editing && user && (
        <EditProfileModal
          user={user}
          onClose={() => setEditing(false)}
          onSuccess={(updated) => {
            updateUser(updated)
            void queryClient.invalidateQueries({ queryKey: ['members'] })
            void queryClient.invalidateQueries({ queryKey: ['household'] })
            setEditing(false)
            showToast('Dados atualizados')
          }}
        />
      )}

      {changingPassword && (
        <ChangePasswordModal
          onClose={() => setChangingPassword(false)}
          onSuccess={() => {
            setChangingPassword(false)
            showToast('Senha alterada')
          }}
        />
      )}
    </div>
  )
}

interface SettingsRowProps {
  icon: IconName
  title: string
  subtitle: string
  children: ReactNode
}

function SettingsRow({ icon, title, subtitle, children }: SettingsRowProps) {
  return (
    <div className="flex items-center gap-3 border-b border-border p-4 last:border-b-0">
      <span className="flex h-[38px] w-[38px] flex-shrink-0 items-center justify-center rounded-[11px] bg-surface-2 text-text-2">
        <Icon name={icon} size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[14.5px] font-semibold">{title}</div>
        <div className="text-[12.5px] text-text-3">{subtitle}</div>
      </div>
      {children}
    </div>
  )
}
