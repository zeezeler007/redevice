<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { Wallet, Download, Lock, TrendingUp, Receipt, Landmark } from 'lucide-vue-next'
import { transactionService } from '@/services/transactionService'
import { useTransactionsStore } from '@/stores/transactions'
import { useAuthStore } from '@/stores/auth'
import { useRequest } from '@/composables/useRequest'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { useForm } from '@/composables/useForm'
import { useToast } from '@/composables/useToast'
import { FEES } from '@/config/fees'
import { formatMoney, formatDate, formatDateTime, orderNumber } from '@/utils/format'
import { toCsv, downloadCsv } from '@/utils/csv'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatCard from '@/components/dashboard/StatCard.vue'
import DataTable from '@/components/ui/DataTable.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import Pagination from '@/components/ui/Pagination.vue'

const PAGE_SIZE = 10
const TYPES = [
  { value: '', label: 'All types' },
  { value: 'sale', label: 'Sales' },
  { value: 'purchase', label: 'Purchases' },
  { value: 'payout', label: 'Payouts' },
  { value: 'fee', label: 'Fees' },
  { value: 'refund', label: 'Refunds' },
]
const TYPE_LABELS = Object.fromEntries(TYPES.filter((t) => t.value).map((t) => [t.value, t.label.replace(/s$/, '')]))

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const store = useTransactionsStore()
const { summary, summaryError } = storeToRefs(store)

const { filters, update, clear, activeCount } = useQueryFilters({
  type: { type: 'string' },
  from: { type: 'string' },
  to: { type: 'string' },
  page: { type: 'number', default: 1, ui: false },
  payout: { type: 'string', ui: false },
})

const query = computed(() => ({ type: filters.value.type, from: filters.value.from, to: filters.value.to }))
const { data, loading, error, run } = useRequest(() => transactionService.list({ ...query.value, page: filters.value.page, pageSize: PAGE_SIZE }))
watch(
  () => [filters.value.type, filters.value.from, filters.value.to, filters.value.page],
  () => {
    if (route.name === 'transactions') run()
  },
  { immediate: true },
)
onMounted(store.loadSummary)

const filterModel = (key) => computed({ get: () => filters.value[key], set: (v) => update({ [key]: v }) })
const type = filterModel('type')
const from = filterModel('from')
const to = filterModel('to')
const page = computed({ get: () => filters.value.page, set: (p) => update({ page: p }) })

const columns = [
  { key: 'createdAt', label: 'Date' },
  { key: 'type', label: 'Type' },
  { key: 'description', label: 'Details', hideOnMobile: true },
  { key: 'reference', label: 'Reference', mono: true },
  { key: 'amount', label: 'Amount', align: 'right' },
  { key: 'status', label: 'Status', align: 'right' },
]

// ---- CSV export of everything matching the filters
const exporting = ref(false)
async function exportCsv() {
  exporting.value = true
  try {
    const all = await transactionService.list({ ...query.value, pageSize: 'all' })
    const csv = toCsv(all.items, [
      { label: 'Date', value: (t) => formatDateTime(t.createdAt) },
      { label: 'Type', value: (t) => TYPE_LABELS[t.type] || t.type },
      { label: 'Details', key: 'description' },
      { label: 'Reference', key: 'reference' },
      { label: 'Direction', key: 'direction' },
      { label: 'Amount (NGN)', value: (t) => (t.direction === 'in' ? t.amount : -t.amount) },
      { label: 'Status', key: 'status' },
      { label: 'Order', value: (t) => orderNumber(t.orderId) },
    ])
    downloadCsv(`redevice-transactions-${new Date().toISOString().slice(0, 10)}.csv`, csv)
    toast.success('Export ready', `${all.items.length} transactions downloaded.`)
  } catch (err) {
    toast.error('Export failed', err.message)
  } finally {
    exporting.value = false
  }
}

// ---- Payout modal (?payout=1 opens it from the dashboard's Withdraw button)
const payoutOpen = ref(filters.value.payout === '1')
watch(payoutOpen, (open) => {
  if (!open && filters.value.payout) router.replace({ query: { ...route.query, payout: undefined } })
})
const account = computed(() => auth.user?.payoutAccount)
const payout = useForm(
  { amount: '' },
  {
    validate: (v) => {
      const amount = Number(v.amount)
      const max = summary.value?.available || 0
      if (!amount) return { amount: 'Enter an amount.' }
      if (amount < FEES.payout.minimum) return { amount: `The minimum payout is ${formatMoney(FEES.payout.minimum)}.` }
      if (amount > max) return { amount: `You can withdraw up to ${formatMoney(max)}.` }
      return {}
    },
    submit: async (v) => {
      await store.requestPayout(Math.round(Number(v.amount)))
      payoutOpen.value = false
      payout.values.amount = ''
      toast.success('Payout requested', `It should reach your bank in ${FEES.payout.timing}.`)
      run()
    },
  },
)
</script>

<template>
  <div>
    <DashHeader eyebrow="Money" title="Transactions">
      <template #actions>
        <BaseButton :disabled="!summary" @click="payoutOpen = true"><Wallet class="size-4" aria-hidden="true" /> Request payout</BaseButton>
      </template>
    </DashHeader>

    <section aria-label="Balances">
      <ErrorState v-if="summaryError" compact :message="summaryError.message" @retry="store.loadSummary" />
      <ul v-else class="grid gap-3 sm:grid-cols-3">
        <template v-if="!summary">
          <li v-for="i in 3" :key="i"><BaseSkeleton class="h-28 w-full rounded-[var(--radius-card)]!" /></li>
        </template>
        <template v-else>
          <li><StatCard label="Available" :value="formatMoney(summary.available)" :icon="Wallet" highlight class="h-full" /></li>
          <li><StatCard label="In escrow" :value="formatMoney(summary.inEscrow)" :icon="Lock" class="h-full" /></li>
          <li><StatCard label="Total earned" :value="formatMoney(summary.totalEarned)" :icon="TrendingUp" class="h-full" /></li>
        </template>
      </ul>
    </section>

    <section class="mt-10" aria-labelledby="history-title">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <h2 id="history-title" class="text-xl font-bold">History</h2>
        <BaseButton variant="outline" size="sm" :loading="exporting" :disabled="!data?.total" @click="exportCsv">
          <Download class="size-4" aria-hidden="true" /> Export CSV
        </BaseButton>
      </div>
      <div class="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <BaseSelect v-model="type" label="Type" :options="TYPES" />
        <BaseInput v-model="from" label="From" type="date" :max="to || undefined" />
        <BaseInput v-model="to" label="To" type="date" :min="from || undefined" />
        <BaseButton v-if="activeCount" variant="ghost" class="sm:mb-0.5" @click="clear()">Clear</BaseButton>
      </div>

      <div class="mt-5">
        <ErrorState v-if="error" :message="error.message" @retry="run" />
        <EmptyState
          v-else-if="!loading && !data?.items.length"
          :icon="Receipt"
          :title="activeCount ? 'No transactions match' : 'No transactions yet'"
          :message="activeCount ? 'Try a different type or date range.' : 'Sales, purchases, fees and payouts will appear here.'"
        >
          <BaseButton v-if="activeCount" @click="clear()">Clear filters</BaseButton>
        </EmptyState>
        <template v-else>
          <DataTable :columns="columns" :rows="data?.items || []" :loading="loading && !data" caption="Transactions">
            <template #cell-createdAt="{ value }"><span class="whitespace-nowrap">{{ formatDate(value) }}</span></template>
            <template #cell-type="{ value }">{{ TYPE_LABELS[value] || value }}</template>
            <template #cell-description="{ row }">
              <span class="line-clamp-1 text-muted">{{ row.description }}</span>
              <RouterLink v-if="row.orderId" :to="`/dashboard/orders/${row.orderId}`" class="font-mono text-xs text-brand hover:underline">{{ orderNumber(row.orderId) }}</RouterLink>
            </template>
            <template #cell-amount="{ row }">
              <span :class="['whitespace-nowrap font-mono font-semibold', row.direction === 'in' ? 'text-success' : 'text-danger-strong']">
                {{ row.direction === 'in' ? '+' : '−' }}{{ formatMoney(row.amount) }}
              </span>
            </template>
            <template #cell-status="{ value }"><StatusPill :status="value" /></template>
          </DataTable>
          <Pagination v-if="data" v-model="page" class="mt-6" :total="data.total" :page-size="PAGE_SIZE" />
        </template>
      </div>
    </section>

    <BaseModal v-model:open="payoutOpen" title="Request payout" :description="`Payouts reach your bank in ${FEES.payout.timing}.`">
      <div v-if="!account" class="space-y-4">
        <FormAlert tone="info" title="Add your bank details first">We need an account to send your money to.</FormAlert>
        <BaseButton to="/dashboard/account#payout" block><Landmark class="size-4" aria-hidden="true" /> Add bank details</BaseButton>
      </div>
      <form v-else id="payout-form" class="space-y-5" novalidate @submit.prevent="payout.handleSubmit">
        <div class="flex items-center gap-3 rounded-2xl bg-surface p-4">
          <Landmark class="size-5 shrink-0 text-muted" aria-hidden="true" />
          <div class="min-w-0">
            <p class="font-semibold">{{ account.bankName }}</p>
            <p class="font-mono text-sm text-muted">{{ account.accountName }} · •••• {{ account.last4 }}</p>
          </div>
          <RouterLink to="/dashboard/account#payout" class="ml-auto text-sm font-semibold text-brand hover:underline">Change</RouterLink>
        </div>
        <FormAlert v-if="payout.formError.value">{{ payout.formError.value }}</FormAlert>
        <BaseInput
          v-model="payout.values.amount"
          label="Amount"
          type="number"
          inputmode="numeric"
          mono
          :min="FEES.payout.minimum"
          :max="summary?.available"
          :helper="`Available: ${formatMoney(summary?.available || 0)} · minimum ${formatMoney(FEES.payout.minimum)}`"
          :error="payout.errors.value.amount"
          required
        >
          <template #prefix><span class="font-mono text-sm">₦</span></template>
          <template #suffix>
            <button type="button" class="label-mono mr-2 rounded-full px-2 py-1 text-brand hover:bg-brand-soft" @click="payout.values.amount = summary?.available || ''">Max</button>
          </template>
        </BaseInput>
      </form>
      <template v-if="account" #footer="{ close }">
        <BaseButton variant="ghost" @click="close">Cancel</BaseButton>
        <BaseButton type="submit" form="payout-form" :loading="payout.submitting.value">Request payout</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>
