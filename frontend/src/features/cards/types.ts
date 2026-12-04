export interface Card {
  id: string
  name: string
  closingDay: number
  dueDay: number
  ownerId: string | null
  color: string
  active: boolean
}

export interface BillPayment {
  cardId: string
  referenceMonth: string
  paidOn: string
  amount: number
}

export interface BillPaymentInput {
  paidOn: string
  amount: number
}

export interface CardInput {
  name: string
  closingDay: number
  dueDay: number
  ownerId: string | null
  color: string
}
