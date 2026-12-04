import type { Transaction, TransactionType } from './types'

export const NO_CARD = 'none'

export interface TransactionFilters {
  type: TransactionType | 'all'
  categoryId: string | 'all'
  memberId: string | 'all'
  payment: string | 'all'
}

export const DEFAULT_FILTERS: TransactionFilters = {
  type: 'all',
  categoryId: 'all',
  memberId: 'all',
  payment: 'all',
}

export function activeFilterCount(filters: TransactionFilters): number {
  return [filters.type, filters.categoryId, filters.memberId, filters.payment].filter(
    (value) => value !== 'all',
  ).length
}

export function hasActiveFilters(filters: TransactionFilters): boolean {
  return activeFilterCount(filters) > 0
}

export function matchesPayment(transaction: Transaction, payment: string): boolean {
  if (payment === 'all') return true
  if (payment === NO_CARD) return !transaction.cardId
  return transaction.cardId === payment
}
