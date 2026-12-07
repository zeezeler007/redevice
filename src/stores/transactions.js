import { defineStore } from 'pinia'
import { ref } from 'vue'
import { transactionService } from '@/services/transactionService'

// Balances are shared by the transactions page and the payout modal.
export const useTransactionsStore = defineStore('transactions', () => {
  const summary = ref(null)
  const summaryError = ref(null)

  async function loadSummary() {
    summaryError.value = null
    try {
      summary.value = await transactionService.summary()
    } catch (err) {
      summaryError.value = err
    }
  }

  async function requestPayout(amount) {
    const txn = await transactionService.requestPayout(amount)
    await loadSummary()
    return txn
  }

  return { summary, summaryError, loadSummary, requestPayout }
})
