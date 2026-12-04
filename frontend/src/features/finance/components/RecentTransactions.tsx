import { useNavigate } from 'react-router-dom'
import { formatDateShort, formatMoney } from '@/lib/format'
import { CategoryIconBadge } from './CategoryIconBadge'
import { SeriesBadge } from './SeriesBadge'
import { useTransactionSheet } from '../TransactionSheetProvider'
import { groupTransactions, latestRegisteredFirst } from '../transactionEntries'
import type { Category, Transaction } from '../types'

interface RecentTransactionsProps {
  transactions: Transaction[]
  categories: Category[]
}

const FALLBACK_CATEGORY: Pick<Category, 'name' | 'color' | 'icon'> = {
  name: '—',
  color: '#94a3b8',
  icon: 'tag',
}

export function RecentTransactions({
  transactions,
  categories,
}: RecentTransactionsProps) {
  const navigate = useNavigate()
  const { openEdit } = useTransactionSheet()
  const byId = new Map(categories.map((c) => [c.id, c]))
  const recent = groupTransactions(transactions).sort(latestRegisteredFirst).slice(0, 5)

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-card">
      <div className="mb-1.5 flex items-center justify-between">
        <div className="text-[15px] font-bold">Últimas transações</div>
        <button
          type="button"
          onClick={() => navigate('/transactions')}
          className="-my-2 -mr-2 rounded-lg px-2 py-2 text-[13px] font-semibold text-primary hover:bg-surface-2"
        >
          Ver todas
        </button>
      </div>

      {recent.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-text-2">
          Nenhuma transação neste mês.
        </p>
      ) : (
        <div className="-mx-5 flex flex-col">
          {recent.map((entry) => {
            const { key, transaction: t, total } = entry
            const category = byId.get(t.categoryId) ?? FALLBACK_CATEGORY
            const isIncome = t.type === 'income'
            return (
              <button
                key={key}
                type="button"
                onClick={() => openEdit(entry)}
                aria-label={`Editar ${t.description}`}
                className="flex items-center gap-3 border-b border-border px-5 py-[11px] text-left transition-colors last:border-0 hover:bg-surface-2/60"
              >
                <CategoryIconBadge icon={category.icon} color={category.color} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">
                    {t.description}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] text-text-3">
                    <span className="whitespace-nowrap">
                      {category.name} · {formatDateShort(t.date)}
                    </span>
                    <SeriesBadge transaction={t} />
                  </span>
                </span>
                <span
                  className={`whitespace-nowrap text-[15px] font-bold tabular-nums ${
                    isIncome ? 'text-income' : 'text-expense'
                  }`}
                >
                  {isIncome ? '+ ' : '− '}
                  {formatMoney(total)}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
