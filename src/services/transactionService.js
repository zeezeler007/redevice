import { api } from './http'
import { E } from './endpoints'
import { decodePage, toApi } from './wire/common'
import { decodeBalances, decodeTransaction } from './wire/orders'

/** @typedef {import('@/mocks/models').Transaction} Transaction */

export const transactionService = {
  /**
   * @param {{ type?: string, from?: string, to?: string, page?: number, pageSize?: number|'all' }} params
   *   from/to are YYYY-MM-DD (inclusive). pageSize 'all' returns everything (CSV export).
   */
  list: async ({ type, from, to, page, pageSize } = {}) =>
    decodePage(await api.get(E.transactions.list, { type: type ? toApi.transactionType(type) : undefined, from, to, page, per_page: pageSize }), decodeTransaction),

  /** @returns {Promise<{ available: number, inEscrow: number, totalEarned: number }>} */
  summary: async () => decodeBalances((await api.get(E.transactions.summary)).data),

  /** Creates a pending payout transaction. @returns {Promise<Transaction>} */
  requestPayout: async (amount) => decodeTransaction((await api.post(E.transactions.payout, { amount })).data),
}
