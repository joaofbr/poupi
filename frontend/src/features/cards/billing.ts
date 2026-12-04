import { formatDateShort, formatPeriodLabel } from '@/lib/format'
import type { SeriesKind } from '@/features/finance/types'
import type { Card } from './types'

export interface Month {
  year: number
  month: number
}

type BillingRule = Pick<Card, 'closingDay' | 'dueDay'>

function daysIn({ year, month }: Month): number {
  return new Date(year, month + 1, 0).getDate()
}

export function addMonths({ year, month }: Month, delta: number): Month {
  const date = new Date(year, month + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() }
}

function isoOf(month: Month, day: number): string {
  const dd = String(Math.min(day, daysIn(month))).padStart(2, '0')
  const mm = String(month.month + 1).padStart(2, '0')
  return `${month.year}-${mm}-${dd}`
}

function parseIso(iso: string): Month & { day: number } {
  const [year, month, day] = iso.split('-').map(Number)
  return { year, month: month - 1, day }
}

export function monthOfIso(iso: string): Month {
  const { year, month } = parseIso(iso)
  return { year, month }
}

export function billMonth(card: BillingRule, purchaseIso: string): Month {
  const { day, ...purchase } = parseIso(purchaseIso)
  return billMonthOf(card, purchase, day)
}

function billMonthOf(card: BillingRule, purchase: Month, day: number): Month {
  const closing =
    day < Math.min(card.closingDay, daysIn(purchase)) ? purchase : addMonths(purchase, 1)
  return card.dueDay > card.closingDay ? closing : addMonths(closing, 1)
}

export function referenceMonth(
  card: BillingRule | null,
  dateIso: string,
  seriesKind: SeriesKind | null,
  seriesIndex: number | null,
): Month {
  if (!card) return monthOfIso(dateIso)
  if (seriesKind === 'installment' && seriesIndex && seriesIndex > 1) {
    const offset = seriesIndex - 1
    const { day, ...month } = parseIso(dateIso)
    const purchase = addMonths(month, -offset)
    const purchaseDay = Math.min(day, daysIn(purchase))
    return addMonths(billMonthOf(card, purchase, purchaseDay), offset)
  }
  return billMonth(card, dateIso)
}

export function billLabel(month: Month): string {
  return formatPeriodLabel(month.year, month.month).toLowerCase()
}

export function billShortLabel(month: Month): string {
  const name = new Date(month.year, month.month, 1).toLocaleDateString('pt-BR', { month: 'long' })
  return month.year === new Date().getFullYear() ? name : `${name} de ${month.year}`
}

export function closesInLabel(days: number): string {
  if (days <= 0) return 'fecha hoje'
  if (days === 1) return 'fecha amanhã'
  return `fecha em ${days} dias`
}

export function dueInLabel(days: number): string {
  if (days < -1) return `venceu há ${-days} dias`
  if (days === -1) return 'venceu ontem'
  if (days === 0) return 'vence hoje'
  if (days === 1) return 'vence amanhã'
  return `vence em ${days} dias`
}

export function lastPurchaseDay(cycle: BillCycle): string {
  const [year, month, day] = cycle.closesOn.split('-').map(Number)
  const last = new Date(year, month - 1, day - 1)
  return `${String(last.getDate()).padStart(2, '0')}/${String(last.getMonth() + 1).padStart(2, '0')}`
}

export interface BillCycle {
  month: Month
  next: Month
  opensOn: string
  closesOn: string
  dueOn: string
}

export function billCycle(card: BillingRule, reference: Month): BillCycle {
  const closingMonth =
    card.dueDay > card.closingDay ? reference : addMonths(reference, -1)
  return {
    month: reference,
    next: addMonths(reference, 1),
    opensOn: isoOf(addMonths(closingMonth, -1), card.closingDay),
    closesOn: isoOf(closingMonth, card.closingDay),
    dueOn: isoOf(reference, card.dueDay),
  }
}

export function billDates(card: BillingRule, reference: Month) {
  const cycle = billCycle(card, reference)
  return {
    closing: formatDateShort(cycle.closesOn),
    due: formatDateShort(cycle.dueOn),
  }
}
