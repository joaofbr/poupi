import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/features/auth/useAuth'
import { formatMoney, formatMonthName } from '@/lib/format'
import { addToLocalList, readLocalList } from '@/lib/localPrefs'
import { usePeriod } from '../PeriodContext'
import { useCategories, useMonthlyTransactions } from '../hooks'
import { getCategoryReport, getMonthlySummary } from '../selectors'

const RECAP_DAYS = 7
const DISMISSED_KEY = 'poupi.dismissed-recaps'

interface MonthRef {
  year: number
  month: number
}

function monthsAgo(count: number): MonthRef {
  const now = new Date()
  const date = new Date(now.getFullYear(), now.getMonth() - count, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function MonthRecapCard() {
  const { user } = useAuth()
  const closed = monthsAgo(1)
  const key = `${user?.id}:${closed.year}-${closed.month}`
  const [dismissed, setDismissed] = useState(() => readLocalList(DISMISSED_KEY).includes(key))

  if (!user || dismissed || new Date().getDate() > RECAP_DAYS) return null

  const dismiss = () => {
    addToLocalList(DISMISSED_KEY, key)
    setDismissed(true)
  }

  return <Recap closed={closed} previous={monthsAgo(2)} onDismiss={dismiss} />
}

function expenseComparison(expense: number, previous: number, previousName: string): string | null {
  if (expense <= 0 || previous <= 0) return null
  const change = Math.round(((expense - previous) / previous) * 100)
  if (change === 0) return `Despesas iguais às de ${previousName}`
  return `Despesas ${Math.abs(change)}% ${change < 0 ? 'abaixo' : 'acima'} de ${previousName}`
}

function Recap({
  closed,
  previous,
  onDismiss,
}: {
  closed: MonthRef
  previous: MonthRef
  onDismiss: () => void
}) {
  const navigate = useNavigate()
  const { goTo } = usePeriod()
  const closedQuery = useMonthlyTransactions(closed.year, closed.month)
  const previousQuery = useMonthlyTransactions(previous.year, previous.month)
  const categories = useCategories().data ?? []

  const transactions = closedQuery.data
  if (!transactions || transactions.length === 0) return null

  const name = formatMonthName(closed.month)
  const summary = getMonthlySummary(transactions)
  const top = getCategoryReport(transactions, categories).entries[0]
  const comparison = previousQuery.data
    ? expenseComparison(
        summary.expense,
        getMonthlySummary(previousQuery.data).expense,
        formatMonthName(previous.month).toLowerCase(),
      )
    : null
  const insights = [
    top ? `Maior gasto: ${top.category.name}, ${top.percent}% das despesas` : null,
    comparison,
  ].filter((line): line is string => line !== null)

  const openReport = () => {
    goTo(closed.year, closed.month)
    navigate('/reports')
  }

  return (
    <section
      aria-labelledby="month-recap-title"
      className="mb-[18px] rounded-2xl border border-border bg-surface p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="month-recap-title" className="text-[15px] font-bold">
            {name} fechou
          </h2>
          <p className="mt-0.5 text-[13px] text-text-2">Veja como foi o mês.</p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Dispensar o resumo de ${name.toLowerCase()}`}
          className="-mr-2 -mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[10px] text-text-3 hover:bg-surface-2 hover:text-text"
        >
          <Icon name="x" size={16} />
        </button>
      </div>

      <dl className="mt-4 grid divide-y divide-border rounded-xl bg-surface-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <RecapValue label="Entrou" value={summary.income} color="var(--income)" />
        <RecapValue label="Saiu" value={summary.expense} color="var(--expense)" />
        <RecapValue
          label={summary.balance >= 0 ? 'Sobrou' : 'Faltou'}
          value={summary.balance}
          color={summary.balance >= 0 ? 'var(--income)' : 'var(--expense)'}
        />
      </dl>

      {insights.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1.5">
          {insights.map((line) => (
            <li key={line} className="flex items-center gap-2 text-[13px] text-text-2">
              <span aria-hidden className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" />
              {line}
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={openReport}
        className="mt-4 flex items-center gap-1.5 rounded-lg px-2 py-2 -ml-2 text-[13px] font-semibold text-primary hover:bg-surface-2"
      >
        Ver o relatório de {name.toLowerCase()}
        <Icon name="chevronRight" size={16} />
      </button>
    </section>
  )
}

function RecapValue({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 px-3.5 py-2.5 sm:block">
      <dt className="text-[13px] font-semibold text-text-2">{label}</dt>
      <dd
        className="whitespace-nowrap text-[15px] font-extrabold tabular-nums tracking-tight sm:mt-0.5 sm:text-[16px] sm:proportional-nums"
        style={{ color }}
      >
        {formatMoney(value)}
      </dd>
    </div>
  )
}
