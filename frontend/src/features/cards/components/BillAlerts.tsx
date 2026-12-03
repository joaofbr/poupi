import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/features/auth/useAuth'
import { useHasFamily } from '@/features/finance/hooks'
import { formatDateShort, formatMoney } from '@/lib/format'
import { addToLocalList, readLocalList } from '@/lib/localPrefs'
import { billShortLabel, closesInLabel, dueInLabel, lastPurchaseDay } from '../billing'
import { useBillAlerts, useCards } from '../hooks'
import type { BillAlert } from '../hooks'
import { cardFinish } from '../palette'

const DISMISSED_KEY = 'poupi.dismissed-bill-alerts'

function titleOf(alert: BillAlert): string {
  const when = alert.kind === 'closing' ? closesInLabel(alert.days) : dueInLabel(alert.days)
  return `${alert.card.name}: fatura ${when}`
}

function detailOf(alert: BillAlert): string {
  if (alert.kind === 'due') {
    return `Fatura de ${billShortLabel(alert.cycle.month)}: ${formatMoney(alert.total)} · vence ${formatDateShort(alert.cycle.dueOn)}`
  }
  const sofar = alert.total > 0 ? `${formatMoney(alert.total)} até agora` : 'Nenhuma compra até agora'
  return `${sofar} · compras até ${lastPurchaseDay(alert.cycle)} entram nela`
}

export function BillAlerts() {
  const { user } = useAuth()
  const hasFamily = useHasFamily()
  const navigate = useNavigate()
  const cards = (useCards().data ?? []).filter(
    (card) => card.active && (!hasFamily || card.ownerId === null || card.ownerId === user?.id),
  )
  const alerts = useBillAlerts(cards)
  const [dismissed, setDismissed] = useState(() => readLocalList(DISMISSED_KEY))

  const visible = alerts.filter((alert) => !dismissed.includes(alert.id))
  if (visible.length === 0) return null

  const dismiss = (id: string) => {
    addToLocalList(DISMISSED_KEY, id)
    setDismissed((current) => [...current, id])
  }

  return (
    <section
      aria-label="Avisos de fatura"
      className="mb-[18px] overflow-hidden rounded-2xl border border-border bg-surface shadow-card"
    >
      {visible.map((alert) => (
        <div key={alert.id} className="flex items-center border-b border-border last:border-b-0">
          <button
            type="button"
            onClick={() => navigate('/cards', { state: { cardId: alert.card.id } })}
            className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 pr-2 text-left hover:bg-surface-2"
          >
            <span
              aria-hidden
              className="h-[26px] w-[40px] flex-shrink-0 rounded-[6px]"
              style={{ background: cardFinish(alert.card.color) }}
            />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold leading-snug text-text">
                {titleOf(alert)}
              </span>
              <span className="mt-0.5 block text-[12.5px] leading-snug text-text-2">
                {detailOf(alert)}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => dismiss(alert.id)}
            aria-label={`Dispensar aviso: ${titleOf(alert)}`}
            className="mr-2 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[10px] text-text-3 hover:bg-surface-2 hover:text-text"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
    </section>
  )
}
