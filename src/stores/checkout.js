import { defineStore } from 'pinia'
import { ref } from 'vue'
import { paymentService } from '@/services/paymentService'

// Checkout drafts are kept per listing for the browser session, so leaving
// checkout (e.g. to sign in or check the listing) doesn't lose the address.
const KEY = 'rd:checkout'

function readDrafts() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || {}
  } catch {
    return {}
  }
}

export const useCheckoutStore = defineStore('checkout', () => {
  const drafts = ref(readDrafts())
  const order = ref(null) // the unpaid order for the current checkout
  const payment = ref(null) // { reference, accessCode, amount, email }

  function saveDraft(listingId, values) {
    drafts.value = { ...drafts.value, [listingId]: { ...values } }
    try {
      sessionStorage.setItem(KEY, JSON.stringify(drafts.value))
    } catch {
      /* storage unavailable: the draft just won't survive a refresh */
    }
  }

  function clearDraft(listingId) {
    const next = { ...drafts.value }
    delete next[listingId]
    drafts.value = next
    try {
      sessionStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  /** The backend creates the unpaid order and starts a Paystack transaction for it in one call. */
  async function startPayment({ listingId, deliveryMethod, deliveryAddress, saveAddress }) {
    payment.value = await paymentService.initialize({ listingId, deliveryMethod, deliveryAddress, saveAddress })
    return payment.value
  }

  /** Ask the backend whether the payment went through. */
  async function verifyPayment() {
    const result = await paymentService.verify(payment.value.reference)
    order.value = result.order
    return result
  }

  function reset() {
    order.value = null
    payment.value = null
  }

  return { drafts, order, payment, saveDraft, clearDraft, startPayment, verifyPayment, reset }
})
