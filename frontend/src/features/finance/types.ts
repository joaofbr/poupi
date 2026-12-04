import type { IconName } from '@/components/ui/Icon'

export type TransactionType = 'income' | 'expense'

export type CategoryKind = TransactionType | 'both'

export interface Category {
  id: string
  name: string
  kind: CategoryKind
  color: string
  icon: IconName
  active: boolean
}

export interface CategoryInput {
  name: string
  kind: CategoryKind
  color: string
  icon: IconName
}

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  date: string
  referenceMonth: string
  categoryId: string
  memberId: string
  description: string
  cardId: string | null
  createdAt: string
  seriesId?: string | null
  seriesKind?: SeriesKind | null
  seriesIndex?: number | null
  seriesTotal?: number | null
  splitTotal?: number | null
}

export interface MonthlyTrendPoint {
  year: number
  month: number
  income: number
  expense: number
}

export type SeriesKind = 'installment' | 'fixed'

export type TransactionScope = 'one' | 'future' | 'all'

export interface TransactionInput {
  type: TransactionType
  amount: number
  date: string
  categoryId: string
  memberIds: string[]
  description: string
  repeat?: number
  repeatMode?: SeriesKind
  cardId?: string | null
}

export interface TransactionDraft {
  type: TransactionType
  amount: number | null
  date: string
  categoryId: string | null
  memberIds: string[]
  description: string
  repeat: number
  repeatMode: SeriesKind | null
  cardId: string | null
  warnings: string[]
}

export type HouseholdPlan = 'individual' | 'family'

export interface FounderOffer {
  individual: number
  family: number
}

export interface Household {
  plan: HouseholdPlan
  founder: FounderOffer | null
}

export type MemberRole = 'Admin' | 'Member'

export interface Member {
  id: string
  name: string
  email: string
  role: MemberRole
  active: boolean
  color: string
  passwordPending: boolean
  inviteDeclined: boolean
  inviteSent?: boolean | null
}

export interface MemberInput {
  name: string
  email: string
  role: MemberRole
}
