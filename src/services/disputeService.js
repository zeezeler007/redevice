import { api, withFieldNames } from './http'
import { E } from './endpoints'
import { USE_MOCKS } from '@/config/env'
import { decodeDispute, decodeDisputeMessage, encodeDisputeInput } from './wire/disputes'

/** @typedef {import('@/mocks/models').Dispute} Dispute */

export const disputeService = {
  /** @returns {Promise<Dispute[]>} */
  list: async ({ status } = {}) => (await api.get(E.disputes.list, { status })).data.map(decodeDispute),

  /** @returns {Promise<Dispute>} */
  get: async (id) => decodeDispute((await api.get(E.disputes.show, { id })).data),

  /**
   * @param {{ orderId, reason, description, desiredOutcome, evidence: string[] }} data
   *   reason is the code (not_as_described…); description is the buyer's text. evidence: URLs from uploadService.
   * @returns {Promise<Dispute>}
   */
  open: async (data) =>
    // The API calls the text "reason" and the code "reason_code".
    decodeDispute((await withFieldNames(api.post(E.disputes.create, encodeDisputeInput(data)), { reason: 'description', reasonCode: 'reason' })).data),

  reply: async (id, { body, attachments = [] }) => decodeDisputeMessage((await api.post(E.disputes.reply, { dispute_id: id, body, attachments })).data),

  /** Mock mode only: pretend an admin resolved the case. */
  simulateResolution: async (id, { outcome, amount } = {}) => {
    if (!USE_MOCKS) throw new Error('simulateResolution is only available in mock mode')
    return decodeDispute((await api.post(E.disputes.mockResolve, { dispute_id: id, outcome, amount })).data)
  },
}
