import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { authApi } from '@/api/auth'
import { Button } from '@/components/ui/Button'
import { FormAlert } from '@/components/ui/FormAlert'
import { Icon } from '@/components/ui/Icon'
import { TextField } from '@/components/ui/TextField'
import { getApiErrorMessage } from '@/lib/apiError'
import type { User } from '@/features/auth/types'

const normalizeEmail = (email: string) => email.trim().toLowerCase()

function profileSchema(currentEmail: string) {
  return z
    .object({
      name: z.string().trim().min(2, 'Informe seu nome.'),
      email: z.string().trim().min(1, 'Informe seu e-mail.').email('E-mail inválido.'),
      currentPassword: z.string(),
    })
    .refine(
      (data) => normalizeEmail(data.email) === currentEmail || data.currentPassword.length > 0,
      { message: 'Confirme sua senha para trocar o e-mail.', path: ['currentPassword'] },
    )
}

type ProfileFormValues = z.infer<ReturnType<typeof profileSchema>>

interface EditProfileModalProps {
  user: User
  onClose: () => void
  onSuccess: (user: User) => void
}

export function EditProfileModal({ user, onClose, onSuccess }: EditProfileModalProps) {
  const [submitError, setSubmitError] = useState('')
  const [emailValue, setEmailValue] = useState(user.email)
  const currentEmail = normalizeEmail(user.email)
  const emailChanged = normalizeEmail(emailValue) !== currentEmail

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema(currentEmail)),
    defaultValues: { name: user.name, email: user.email, currentPassword: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError('')
    try {
      const updated = await authApi.updateProfile({
        name: values.name.trim(),
        email: values.email.trim(),
        currentPassword: emailChanged ? values.currentPassword : null,
      })
      onSuccess(updated)
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'Não foi possível salvar seus dados.'))
    }
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-[18px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile-title"
        className="max-h-[94vh] w-full max-w-[420px] overflow-y-auto rounded-[20px] border border-border bg-surface p-[22px] shadow-card-lg"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="edit-profile-title" className="text-[17px] font-extrabold tracking-tight">
              Seus dados
            </h2>
            <p className="mt-[3px] text-[13px] text-text-2">
              O nome aparece para a família; o e-mail é o que você usa para entrar.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-text-3 hover:bg-surface-2"
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} noValidate>
          {submitError && <FormAlert message={submitError} />}

          <TextField
            label="Nome"
            autoComplete="name"
            leadingIcon="user"
            error={errors.name?.message}
            {...register('name')}
          />

          <TextField
            label="E-mail"
            type="email"
            autoComplete="email"
            leadingIcon="mail"
            error={errors.email?.message}
            {...register('email', {
              onChange: (event) => setEmailValue(event.target.value),
            })}
          />

          {emailChanged && (
            <TextField
              label="Sua senha, para confirmar a troca de e-mail"
              autoComplete="current-password"
              leadingIcon="lock"
              passwordToggle
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />
          )}

          <Button type="submit" fullWidth loading={isSubmitting} loadingLabel="Salvando...">
            Salvar
          </Button>
        </form>
      </div>
    </div>
  )
}
