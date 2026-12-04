import { apiClient } from '@/api/client'
import type { Month } from './billing'
import type { BillPayment, BillPaymentInput, Card, CardInput } from './types'

const paymentPath = (cardId: string, month: Month) =>
  `/cards/${cardId}/payments/${month.year}/${month.month + 1}`

export const cardsApi = {
  async getPayments(month: Month): Promise<BillPayment[]> {
    const { data } = await apiClient.get<BillPayment[]>('/cards/payments', {
      params: { year: month.year, month: month.month + 1 },
    })
    return data
  },

  async setPayment(cardId: string, month: Month, input: BillPaymentInput): Promise<BillPayment> {
    const { data } = await apiClient.put<BillPayment>(paymentPath(cardId, month), input)
    return data
  },

  async removePayment(cardId: string, month: Month): Promise<void> {
    await apiClient.delete(paymentPath(cardId, month))
  },

  async getCards(): Promise<Card[]> {
    const { data } = await apiClient.get<Card[]>('/cards')
    return data
  },

  async createCard(input: CardInput): Promise<Card> {
    const { data } = await apiClient.post<Card>('/cards', input)
    return data
  },

  async updateCard(id: string, input: CardInput): Promise<Card> {
    const { data } = await apiClient.put<Card>(`/cards/${id}`, input)
    return data
  },

  async setCardActive(id: string, active: boolean): Promise<Card> {
    const { data } = await apiClient.patch<Card>(`/cards/${id}/active`, { active })
    return data
  },

  async assignCard(cardId: string, transactionIds: string[]): Promise<void> {
    await apiClient.post('/transactions/assign-card', { cardId, transactionIds })
  },
}
