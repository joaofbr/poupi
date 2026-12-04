import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { QueryError } from '@/components/ui/QueryError'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/ToastProvider'
import { getApiErrorMessage } from '@/lib/apiError'
import { plural } from '@/lib/format'
import { CategoryIconBadge } from '@/features/finance/components/CategoryIconBadge'
import type { Category, CategoryInput, CategoryKind } from '@/features/finance/types'
import {
  useCategories,
  useCategoryUsage,
  useCreateCategory,
  useSetCategoryActive,
  useUpdateCategory,
} from '@/features/finance/hooks'
import { CategoryFormModal } from '../components/CategoryFormModal'

const KIND_LABELS: Record<CategoryKind, string> = {
  income: 'Receita',
  expense: 'Despesa',
  both: 'Receita e despesa',
}

export function CategoriesPage() {
  const { showToast } = useToast()
  const categoriesQuery = useCategories()
  const usageQuery = useCategoryUsage()
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory()
  const setActiveMutation = useSetCategoryActive()

  const [modal, setModal] = useState<{ editing: Category | null } | null>(null)

  const categories = categoriesQuery.data ?? []
  const usage = usageQuery.data ?? {}
  const saving = createMutation.isPending || updateMutation.isPending

  const showError = (fallback: string) => (error: unknown) =>
    showToast(getApiErrorMessage(error, fallback), 'warning')

  const handleSubmit = (input: CategoryInput) => {
    if (modal?.editing) {
      updateMutation.mutate(
        { id: modal.editing.id, input },
        {
          onSuccess: () => {
            setModal(null)
            showToast('Categoria atualizada')
          },
          onError: showError('Não foi possível salvar a categoria'),
        },
      )
    } else {
      createMutation.mutate(input, {
        onSuccess: () => {
          setModal(null)
          showToast('Categoria criada')
        },
        onError: showError('Não foi possível criar a categoria'),
      })
    }
  }

  const handleSetActive = (category: Category, active: boolean) => {
    setActiveMutation.mutate(
      { id: category.id, active },
      {
        onSuccess: () => {
          setModal(null)
          showToast(active ? 'Categoria reativada' : 'Categoria inativada', 'neutral')
        },
        onError: showError('Não foi possível alterar a categoria'),
      },
    )
  }

  const editing = modal?.editing ?? null

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[13.5px] text-text-2">
          Organize receitas e despesas por categoria.
        </p>
        <Button
          type="button"
          className="flex-shrink-0"
          data-tour="new-category"
          onClick={() => setModal({ editing: null })}
        >
          <Icon name="plus" size={18} />
          Nova
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
        {categoriesQuery.isError ? (
          <QueryError onRetry={() => void categoriesQuery.refetch()} />
        ) : categoriesQuery.isLoading ? (
          <div className="flex flex-col gap-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} height={52} />
            ))}
          </div>
        ) : (
          categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              count={usage[category.id] ?? 0}
              onEdit={() => setModal({ editing: category })}
            />
          ))
        )}
      </div>

      {modal && (
        <CategoryFormModal
          editing={editing}
          saving={saving}
          changingStatus={setActiveMutation.isPending}
          onClose={() => setModal(null)}
          onSubmit={handleSubmit}
          onSetActive={editing ? (active) => handleSetActive(editing, active) : undefined}
        />
      )}
    </div>
  )
}

interface CategoryRowProps {
  category: Category
  count: number
  onEdit: () => void
}

function CategoryRow({ category, count, onEdit }: CategoryRowProps) {
  return (
    <div
      className={`border-b border-border last:border-b-0 ${category.active ? '' : 'opacity-60'}`}
    >
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Editar ${category.name}`}
        className="flex w-full min-w-0 items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-surface-2/60"
      >
        <CategoryIconBadge
          icon={category.icon}
          color={category.color}
          size={42}
          iconSize={20}
          muted={!category.active}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-semibold">
            {category.name}
            {!category.active && (
              <span className="ml-2 text-[12px] font-medium text-text-3">
                (inativa)
              </span>
            )}
          </span>
          <span className="mt-0.5 block truncate text-[12.5px] text-text-3">
            {KIND_LABELS[category.kind]} · {plural(count, 'lançamento', 'lançamentos')}
          </span>
        </span>
        <Icon name="chevronRight" size={18} className="flex-shrink-0 text-text-3" />
      </button>
    </div>
  )
}
