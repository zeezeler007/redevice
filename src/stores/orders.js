import { defineStore } from 'pinia'
import { ref } from 'vue'
import { orderService } from '@/services/orderService'

// The order open on the detail page, with the actions that move it through escrow.
export const useOrdersStore = defineStore('orders', () => {
  const current = ref(null)
  const loading = ref(false)
  const error = ref(null)
  const acting = ref(null) // name of the action in flight

  async function load(id) {
    loading.value = true
    error.value = null
    if (current.value?.id !== id) current.value = null
    try {
      current.value = await orderService.get(id)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  async function act(name, fn) {
    acting.value = name
    try {
      current.value = await fn()
      return current.value
    } finally {
      acting.value = null
    }
  }

  const ship = (details) => act('ship', () => orderService.ship(current.value.id, details))
  const confirmDelivery = () => act('confirm', () => orderService.confirmDelivery(current.value.id))
  const accept = () => act('accept', () => orderService.accept(current.value.id))

  return { current, loading, error, acting, load, ship, confirmDelivery, accept }
})
