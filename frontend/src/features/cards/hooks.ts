import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { daysFromToday, todayIso } from '@/lib/format'
import { financeApi } from '@/features/finance/api'
import { groupTransactions } from '@/features/finance/transactionEntries'
import type { Transaction } from '@/features/finance/types'
import { cardsApi } from './api'
import { addMonths, billCycle, billMonth } from './billing'
import type { BillCycle, Month } from './billing'
import type { BillPayment, BillPaymentInput, Card, CardInput } from './types'

export interface OpenBill {
  cycle: BillCycle
  total: number
  purchases: number
}

export interface ClosedBill extends OpenBill {
  payment: BillPayment | null
}

const CLOSING_ALERT_DAYS = 3
const DUE_ALERT_DAYS = 5

export interface BillAlert {
  id: string
  kind: 'closing' | 'due'
  card: Card
  cycle: BillCycle
  days: number
  total: number
}

const monthKey = ({ year, month }: Month) => `${year}-${month}`

const uniqueMonths = (months: Month[]) => [
  ...new Map(months.map((month) => [monthKey(month), month])).values(),
]

export function useBillPayments(months: Month[]) {
  const unique = uniqueMonths(months)
  const queries = useQueries({
    queries: unique.map((month) => ({
      queryKey: ['card-payments', month.year, month.month],
      queryFn: () => cardsApi.getPayments(month),
    })),
  })
  const byMonth = new Map(unique.map((month, index) => [monthKey(month), queries[index].data]))

  return {
    paymentOf: (card: Card, month: Month) =>
      byMonth.get(monthKey(month))?.find((payment) => payment.cardId === card.id) ?? null,
    ready: queries.every((query) => query.data),
    isError: queries.some((query) => query.isError),
    refetch: () => queries.forEach((query) => void query.refetch()),
  }
}

function useBillTotals(months: Month[]) {
  const unique = uniqueMonths(months)
  const queries = useQueries({
    queries: unique.map((month) => ({
      queryKey: ['transactions', month.year, month.month],
      queryFn: (): Promise<Transaction[]> =>
        financeApi.getMonthlyTransactions(month.year, month.month),
    })),
  })
  const byMonth = new Map(unique.map((month, index) => [monthKey(month), queries[index].data]))

  const chargesOf = (card: Card, month: Month) =>
    byMonth.get(monthKey(month))?.filter((t) => t.type === 'expense' && t.cardId === card.id)

  return {
    chargesOf,
    ready: queries.every((query) => query.data),
    isLoading: queries.some((query) => query.isLoading),
    isError: queries.some((query) => query.isError),
    refetch: () => queries.forEach((query) => void query.refetch()),
  }
}

const sumOf = (transactions: Transaction[]) => transactions.reduce((sum, t) => sum + t.amount, 0)

export function useOpenBills(cards: Card[]) {
  const today = todayIso()
  const cycles = new Map(cards.map((card) => [card.id, openCycleOf(card, today)]))
  const totals = useBillTotals([...cycles.values()].map((cycle) => cycle.month))

  const bills = new Map<string, OpenBill>()
  if (totals.ready) {
    for (const card of cards) {
      const cycle = cycles.get(card.id)
      const charges = cycle && totals.chargesOf(card, cycle.month)
      if (!cycle || !charges) continue
      bills.set(card.id, {
        cycle,
        total: sumOf(charges),
        purchases: groupTransactions(charges).length,
      })
    }
  }

  return {
    bills,
    isLoading: totals.isLoading,
    isError: totals.isError,
    refetch: totals.refetch,
  }
}

function openCycleOf(card: Card, today: string): BillCycle {
  return billCycle(card, billMonth(card, today))
}

export function useClosedBills(cards: Card[]) {
  const today = todayIso()
  const closed = cards.map((card) => ({
    card,
    cycle: billCycle(card, addMonths(openCycleOf(card, today).month, -1)),
  }))
  const months = closed.map(({ cycle }) => cycle.month)
  const totals = useBillTotals(months)
  const payments = useBillPayments(months)

  const bills = new Map<string, ClosedBill>()
  if (totals.ready && payments.ready) {
    for (const { card, cycle } of closed) {
      const charges = totals.chargesOf(card, cycle.month) ?? []
      if (charges.length === 0) continue
      bills.set(card.id, {
        cycle,
        total: sumOf(charges),
        purchases: groupTransactions(charges).length,
        payment: payments.paymentOf(card, cycle.month),
      })
    }
  }

  return {
    bills,
    isError: totals.isError || payments.isError,
    refetch: () => {
      totals.refetch()
      payments.refetch()
    },
  }
}

export function useBillAlerts(cards: Card[]): BillAlert[] {
  const today = todayIso()
  const closing = cards
    .map((card) => ({ card, cycle: openCycleOf(card, today) }))
    .filter(({ cycle }) => daysFromToday(cycle.closesOn) <= CLOSING_ALERT_DAYS)
  const openTotals = useBillTotals(closing.map(({ cycle }) => cycle.month))
  const closed = useClosedBills(cards)
  if (!openTotals.ready) return []

  const alertOf = (kind: BillAlert['kind'], card: Card, cycle: BillCycle, total: number): BillAlert => ({
    id: `${kind}:${card.id}:${monthKey(cycle.month)}`,
    kind,
    card,
    cycle,
    days: daysFromToday(kind === 'due' ? cycle.dueOn : cycle.closesOn),
    total,
  })

  const due = cards.flatMap((card) => {
    const bill = closed.bills.get(card.id)
    if (!bill || bill.payment) return []
    const days = daysFromToday(bill.cycle.dueOn)
    return days >= 0 && days <= DUE_ALERT_DAYS
      ? [alertOf('due', card, bill.cycle, bill.total)]
      : []
  })
  return [
    ...due,
    ...closing.map(({ card, cycle }) =>
      alertOf('closing', card, cycle, sumOf(openTotals.chargesOf(card, cycle.month) ?? [])),
    ),
  ]
}

export function useCards() {
  return useQuery<Card[]>({
    queryKey: ['cards'],
    queryFn: () => cardsApi.getCards(),
  })
}

function useInvalidateCards() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['cards'] })
}

export function useSaveCard() {
  const invalidate = useInvalidateCards()
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: CardInput }) =>
      id ? cardsApi.updateCard(id, input) : cardsApi.createCard(input),
    onSuccess: invalidate,
  })
}

export function useSetCardActive() {
  const invalidate = useInvalidateCards()
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      cardsApi.setCardActive(id, active),
    onSuccess: invalidate,
  })
}

interface BillPaymentTarget {
  cardId: string
  month: Month
}

function useInvalidatePayments() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['card-payments'] })
}

export function useSaveBillPayment() {
  const invalidate = useInvalidatePayments()
  return useMutation({
    mutationFn: ({ cardId, month, input }: BillPaymentTarget & { input: BillPaymentInput }) =>
      cardsApi.setPayment(cardId, month, input),
    onSuccess: invalidate,
  })
}

export function useRemoveBillPayment() {
  const invalidate = useInvalidatePayments()
  return useMutation({
    mutationFn: ({ cardId, month }: BillPaymentTarget) => cardsApi.removePayment(cardId, month),
    onSuccess: invalidate,
  })
}

export function useAssignCard() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ cardId, transactionIds }: { cardId: string; transactionIds: string[] }) =>
      cardsApi.assignCard(cardId, transactionIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  })
}
