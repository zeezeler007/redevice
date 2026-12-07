import { defineStore } from 'pinia'
import { ref } from 'vue'
import { disputeService } from '@/services/disputeService'

// The dispute open on the detail page and its message thread.
export const useDisputesStore = defineStore('disputes', () => {
  const current = ref(null)
  const loading = ref(false)
  const error = ref(null)

  async function load(id) {
    loading.value = true
    error.value = null
    if (current.value?.id !== id) current.value = null
    try {
      current.value = await disputeService.get(id)
    } catch (err) {
      error.value = err
    } finally {
      loading.value = false
    }
  }

  async function reply(message) {
    const sent = await disputeService.reply(current.value.id, message)
    current.value = { ...current.value, messages: [...current.value.messages, sent] }
    return sent
  }

  async function simulateResolution(options) {
    current.value = await disputeService.simulateResolution(current.value.id, options)
    return current.value
  }

  return { current, loading, error, load, reply, simulateResolution }
})
