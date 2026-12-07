<script setup>
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Package, ChevronRight } from 'lucide-vue-next'
import { orderService } from '@/services/orderService'
import { useRequest } from '@/composables/useRequest'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { formatMoney, formatDate, orderNumber } from '@/utils/format'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import Pagination from '@/components/ui/Pagination.vue'

const PAGE_SIZE = 10
const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'paid,shipped,delivered', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'refunded,cancelled', label: 'Refunded or cancelled' },
]

const route = useRoute()
const { filters, update } = useQueryFilters({
  role: { type: 'string', default: 'buyer', ui: false },
  status: { type: 'string' },
  page: { type: 'number', default: 1, ui: false },
})

const { data, loading, error, run } = useRequest(() =>
  orderService.list({ role: filters.value.role, status: filters.value.status, page: filters.value.page, pageSize: PAGE_SIZE }),
)
watch(
  () => route.query,
  () => {
    if (route.name === 'orders') run()
  },
  { immediate: true },
)

const status = computed({ get: () => filters.value.status, set: (v) => update({ status: v }) })
const page = computed({ get: () => filters.value.page, set: (p) => update({ page: p }) })
const isBuyer = computed(() => filters.value.role !== 'seller')
</script>

<template>
  <div>
    <DashHeader eyebrow="Orders" title="Orders" description="Track deliveries, accept devices and follow your sales through escrow." />

    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex rounded-full border border-line p-1" role="tablist" aria-label="Order type">
        <button
          v-for="r in [{ id: 'buyer', label: 'Purchases' }, { id: 'seller', label: 'Sales' }]"
          :key="r.id"
          type="button"
          role="tab"
          :aria-selected="filters.role === r.id"
          :class="['h-9 flex-1 whitespace-nowrap rounded-full px-5 text-sm font-semibold sm:flex-none', filters.role === r.id ? 'bg-inverse text-inverse-fg' : 'hover:bg-surface']"
          @click="update({ role: r.id, status: '' })"
        >
          {{ r.label }}
        </button>
      </div>
      <div class="sm:w-60">
        <BaseSelect v-model="status" label="Filter by status" hide-label :options="STATUS_FILTERS" />
      </div>
    </div>

    <div class="mt-6" :aria-busy="loading">
      <ErrorState v-if="error" :message="error.message" @retry="run" />
      <ul v-else-if="loading && !data" class="space-y-3">
        <li v-for="i in 4" :key="i"><BaseSkeleton class="h-24 w-full rounded-[var(--radius-card)]!" /></li>
      </ul>
      <EmptyState
        v-else-if="!data?.items.length"
        :icon="Package"
        :title="filters.status ? 'No orders with this status' : isBuyer ? 'No purchases yet' : 'No sales yet'"
        :message="isBuyer ? 'Devices you buy will show up here, with tracking and escrow status.' : 'When someone buys one of your devices it appears here.'"
        :action-label="isBuyer ? 'Browse devices' : 'Create a listing'"
        :action-to="isBuyer ? '/search' : '/dashboard/listings/new'"
      />
      <template v-else>
        <ul :class="['space-y-3 transition-opacity', loading && 'opacity-50']">
          <li v-for="o in data.items" :key="o.id">
            <RouterLink :to="`/dashboard/orders/${o.id}`" class="flex items-center gap-4 rounded-[var(--radius-card)] border border-line p-4 transition hover:border-fg/30 hover:bg-surface">
              <img :src="o.listing.photo" alt="" width="64" height="64" class="size-16 shrink-0 rounded-xl border border-line object-cover" />
              <div class="min-w-0 flex-1">
                <p class="truncate font-semibold">{{ o.listing.title }}</p>
                <p class="label-mono mt-1 text-[10px] text-muted">{{ orderNumber(o.id) }} · {{ formatDate(o.createdAt) }} · {{ isBuyer ? `from ${o.seller?.name}` : `to ${o.buyer?.name}` }}</p>
                <StatusPill :status="o.status" class="mt-2 sm:hidden" />
              </div>
              <StatusPill :status="o.status" class="hidden sm:inline-flex" />
              <p class="shrink-0 text-right font-bold">
                {{ formatMoney(isBuyer ? o.total : o.amount) }}
                <span class="block text-xs font-normal text-muted">{{ isBuyer ? 'paid' : 'sale' }}</span>
              </p>
              <ChevronRight class="hidden size-5 shrink-0 text-muted sm:block" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
        <Pagination v-model="page" class="mt-8" :total="data.total" :page-size="PAGE_SIZE" />
      </template>
    </div>
  </div>
</template>
