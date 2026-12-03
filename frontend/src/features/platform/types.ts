import type { HouseholdPlan } from '@/features/finance/types'

export interface PlatformOverview {
  activeAccounts: number
  pendingAccounts: number
  suspendedAccounts: number
  familyAccounts: number
  users: number
  signupsLast30Days: number
}

export interface WeeklyActivity {
  weekStart: string
  entries: number
  activeAccounts: number
}

export interface Cohort {
  month: string
  approved: number
  activeNextMonth: number
  nextMonthInProgress: boolean
}

export interface PlatformMetrics {
  activeLast7Days: number
  activeLast30Days: number
  weeks: WeeklyActivity[]
  cohorts: Cohort[]
}

export type AccountStatus = 'pending' | 'active' | 'suspended'

export interface Account {
  id: string
  status: AccountStatus
  plan: HouseholdPlan
  createdAt: string
  ownerName: string
  ownerEmail: string
  memberCount: number
}

export type AccountAction = 'approve' | 'reject' | 'suspend' | 'reactivate' | 'delete'

export interface AccountActionResult {
  emailSent: boolean
}
