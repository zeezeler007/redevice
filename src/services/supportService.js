import { api } from './http'
import { E } from './endpoints'

export const supportService = {
  /**
   * @param {{ name: string, email: string, topic: string, orderId?: number, message: string, attachment?: string }} data
   *   attachment: URL returned by uploadService.upload
   * @returns {Promise<{ ticketNumber: string, createdAt: string, expectedResponse: string }>}
   */
  createTicket: async ({ name, email, topic, orderId, message, attachment }) => {
    const { data } = await api.post(E.support.createTicket, { name, email, topic, order_id: orderId ?? null, message, attachment_url: attachment ?? null })
    return { ticketNumber: data.ticket_number, createdAt: data.created_at, expectedResponse: data.expected_response }
  },
}
