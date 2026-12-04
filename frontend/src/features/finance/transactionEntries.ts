import type { Transaction } from './types'

export interface TransactionEntry {
  key: string
  transaction: Transaction
  parts: Transaction[]
  total: number
  memberIds: string[]
  createdAt: string
}

export type TransactionOrder = 'date' | 'registered'

export function groupTransactions(transactions: Transaction[]): TransactionEntry[] {
  const entries = new Map<string, TransactionEntry>()
  for (const t of transactions) {
    const key = t.seriesId ? `${t.seriesId}:${t.seriesIndex ?? 1}` : t.id
    const entry = entries.get(key)
    if (!entry) {
      entries.set(key, {
        key,
        transaction: t,
        parts: [t],
        total: t.amount,
        memberIds: [t.memberId],
        createdAt: t.createdAt,
      })
      continue
    }
    entry.parts.push(t)
    entry.total = roundCents(entry.total + t.amount)
    if (!entry.memberIds.includes(t.memberId)) entry.memberIds.push(t.memberId)
    if (Date.parse(t.createdAt) < Date.parse(entry.createdAt)) entry.createdAt = t.createdAt
  }
  return [...entries.values()]
}

export function sortEntries<T extends { entry: TransactionEntry }>(
  rows: T[],
  order: TransactionOrder,
): T[] {
  if (order === 'date') return rows
  return [...rows].sort((a, b) => latestRegisteredFirst(a.entry, b.entry))
}

export function latestRegisteredFirst(a: TransactionEntry, b: TransactionEntry): number {
  return (
    Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
    b.transaction.date.localeCompare(a.transaction.date)
  )
}

export function shareOf(entry: TransactionEntry, memberId: string): number {
  return roundCents(
    entry.parts
      .filter((p) => p.memberId === memberId)
      .reduce((acc, p) => acc + p.amount, 0),
  )
}

function roundCents(value: number): number {
  return Math.round(value * 100) / 100
}
