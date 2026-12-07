import { api } from './http'
import { E } from './endpoints'
import { decodePage, listToApi, toApi } from './wire/common'
import { decodeOrder } from './wire/orders'

/** @typedef {import('@/mocks/models').Order} Order */

// Orders are created by paymentService.initialize (the backend's checkout endpoint).
export const orderService = {
  /** @param {{ role: 'buyer'|'seller', status?: string|string[], page?, pageSize? }} params */
  list: async ({ role, status, page, pageSize } = {}) => {
    const statuses = typeof status === 'string' ? status.split(',').filter(Boolean) : status
    const res = await api.get(E.orders.list, { role, status: listToApi(toApi.orderStatus, statuses), page, per_page: pageSize })
    return decodePage(res, decodeOrder)
  },

  /** @returns {Promise<Order>} */
  get: async (id) => decodeOrder((await api.get(E.orders.show, { id })).data),

  /** Seller. @returns {Promise<Order>} */
  ship: async (id, { trackingNumber, carrier }) =>
    decodeOrder((await api.post(E.orders.ship, { order_id: id, shipping_partner: carrier, waybill_number: trackingNumber })).data),

  /** Buyer. Starts the inspection window. @returns {Promise<Order>} */
  confirmDelivery: async (id) => decodeOrder((await api.post(E.orders.confirmDelivery, { order_id: id })).data),

  /** Buyer accepts the device; escrow is released to the seller. @returns {Promise<Order>} */
  accept: async (id) => decodeOrder((await api.post(E.orders.accept, { order_id: id })).data),

  /** Buyer cancels an unpaid order. @returns {Promise<Order>} */
  cancel: async (id) => decodeOrder((await api.post(E.orders.cancel, { order_id: id })).data),
}
