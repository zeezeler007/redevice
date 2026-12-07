import { api, getCurrentUserId } from './http'
import { E } from './endpoints'
import { USE_MOCKS } from '@/config/env'
import { deliveryOption } from '@/config/fees'
import { decodePaymentInit, decodePaymentVerify, encodeCheckoutInput } from './wire/orders'

/** @typedef {import('@/mocks/models').Order} Order */

export const paymentService = {
  /**
   * Checkout: the backend creates the order and initialises a Paystack transaction.
   * @param {{ listingId, deliveryMethod, deliveryAddress, saveAddress }} checkout
   * @returns {Promise<{ reference: string, accessCode: string, authorizationUrl: string, amount: number, orderId: number, email: string }>}
   */
  initialize: async ({ listingId, deliveryMethod, deliveryAddress, saveAddress }) => {
    const body = encodeCheckoutInput({
      buyerId: getCurrentUserId(),
      listingId,
      deliveryMethod,
      deliveryFee: deliveryOption(deliveryMethod).price,
      deliveryAddress,
      saveAddress,
    })
    return decodePaymentInit((await api.post(E.transactions.initialize, body)).data)
  },

  /**
   * Ask the backend to verify the transaction with Paystack.
   * @returns {Promise<{ status: 'success'|'failed'|'abandoned'|'refunded', order: Order }>}
   */
  verify: async (reference) => decodePaymentVerify((await api.post(E.transactions.verify, { reference })).data),

  /**
   * Mock mode only: record what happened in the simulated Paystack popup.
   * TODO(paystack): replace with Paystack inline JS — PaystackPop.setup({ key, email, amount (kobo),
   * access_code / ref: reference, callback: () => verify(reference), onClose: () => … }). The real popup
   * talks to Paystack directly, so nothing is sent to our API at this step.
   */
  completeMockPayment: (reference, outcome) => {
    if (!USE_MOCKS) throw new Error('completeMockPayment is only available in mock mode')
    return api.post(E.transactions.mockComplete, { reference, outcome })
  },
}
