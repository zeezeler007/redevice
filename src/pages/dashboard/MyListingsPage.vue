<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Plus, Eye, Heart, Pencil, Pause, Play, Trash2, Search, ListPlus } from 'lucide-vue-next'
import { listingService } from '@/services/listingService'
import { useRequest } from '@/composables/useRequest'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatMoney, formatDate } from '@/utils/format'
import { coverPhoto } from '@/components/listing/listingMeta'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import Pagination from '@/components/ui/Pagination.vue'

const TABS = [
  { id: 'active', label: 'Active', statuses: ['active', 'paused'] },
  { id: 'drafts', label: 'Drafts', statuses: ['draft'] },
  { id: 'sold', label: 'Sold', statuses: ['sold'] },
  { id: 'ended', label: 'Ended', statuses: ['ended'] },
]
const PAGE_SIZE = 10

const route = useRoute()
const toast = useToast()
const confirm = useConfirm()
const { filters, update } = useQueryFilters({
  tab: { type: 'string', default: 'active', ui: false },
  q: { type: 'string' },
  page: { type: 'number', default: 1, ui: false },
})

const tab = computed(() => TABS.find((t) => t.id === filters.value.tab) || TABS[0])
const { data, loading, error, run } = useRequest(() =>
  listingService.mine({ status: tab.value.statuses, q: filters.value.q, page: filters.value.page, pageSize: PAGE_SIZE }),
)
watch(
  () => route.query,
  () => {
    if (route.name === 'my-listings') run()
  },
  { immediate: true },
)

const counts = computed(() => data.value?.counts || {})
const tabCount = (t) => t.statuses.reduce((sum, s) => sum + (counts.value[s] || 0), 0)

// Search box, applied after a short pause.
const search = ref(filters.value.q)
let timer
watch(search, (q) => {
  clearTimeout(timer)
  timer = setTimeout(() => update({ q: q.trim() }), 350)
})

const page = computed({ get: () => filters.value.page, set: (p) => update({ page: p }) })

const busy = ref(null)
async function setStatus(listing, status) {
  busy.value = listing.id
  try {
    await listingService.update(listing.id, { status })
    toast.success(status === 'paused' ? 'Listing paused' : 'Listing is live', status === 'paused' ? 'Buyers can’t see it until you activate it again.' : 'Buyers can see it again.')
    run()
  } catch (err) {
    toast.error('Couldn’t update the listing', err.message)
  } finally {
    busy.value = null
  }
}

async function remove(listing) {
  const ok = await confirm({
    title: 'Delete this listing?',
    message: `“${listing.title || 'Untitled draft'}” will be removed for good. This can’t be undone.`,
    confirmText: 'Delete listing',
    danger: true,
  })
  if (!ok) return
  busy.value = listing.id
  try {
    await listingService.remove(listing.id)
    toast.success('Listing deleted')
    run()
  } catch (err) {
    toast.error('Couldn’t delete the listing', err.message)
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <div>
    <DashHeader eyebrow="Selling" title="My listings">
      <template #actions>
        <BaseButton to="/dashboard/listings/new"><Plus class="size-4" aria-hidden="true" /> Create listing</BaseButton>
      </template>
    </DashHeader>

    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <nav class="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1" aria-label="Listing status">
        <button
          v-for="t in TABS"
          :key="t.id"
          type="button"
          :aria-current="tab.id === t.id ? 'page' : undefined"
          :class="['inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold', tab.id === t.id ? 'bg-inverse text-inverse-fg' : 'border border-line hover:bg-surface']"
          @click="update({ tab: t.id })"
        >
          {{ t.label }}
          <span v-if="data" :class="['rounded-full px-1.5 font-mono text-xs', tab.id === t.id ? 'bg-inverse-fg/15' : 'bg-surface']">{{ tabCount(t) }}</span>
        </button>
      </nav>
      <div class="relative lg:w-72">
        <label for="listing-search" class="sr-only">Search your listings</label>
        <Search class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id="listing-search"
          v-model="search"
          type="search"
          placeholder="Search your listings"
          class="h-11 w-full rounded-full border border-line bg-bg pl-10 pr-4 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
        />
      </div>
    </div>

    <div class="mt-6" :aria-busy="loading">
      <ErrorState v-if="error" :message="error.message" @retry="run" />
      <ul v-else-if="loading && !data" class="space-y-3">
        <li v-for="i in 4" :key="i"><BaseSkeleton class="h-28 w-full rounded-[var(--radius-card)]!" /></li>
      </ul>
      <EmptyState
        v-else-if="!data?.items.length && filters.q"
        :icon="Search"
        title="No listings match"
        :message="`Nothing in ${tab.label.toLowerCase()} matches “${filters.q}”.`"
        action-label="Clear search"
        @action="search = ''"
      />
      <EmptyState
        v-else-if="!data?.items.length"
        :icon="ListPlus"
        :title="tab.id === 'active' ? 'No active listings' : `No ${tab.label.toLowerCase()} listings`"
        :message="tab.id === 'active' ? 'List a phone in a few minutes. Broken ones sell too.' : 'Listings will show here when they move to this tab.'"
        action-label="Create your first listing"
        action-to="/dashboard/listings/new"
      />
      <template v-else>
        <ul :class="['space-y-3 transition-opacity', loading && 'opacity-50']">
          <li v-for="l in data.items" :key="l.id" class="flex flex-col gap-4 rounded-[var(--radius-card)] border border-line p-4 sm:flex-row sm:items-center">
            <RouterLink :to="l.status === 'draft' ? `/dashboard/listings/${l.id}/edit` : `/listing/${l.id}`" class="flex min-w-0 flex-1 items-center gap-4">
              <img :src="coverPhoto(l)" alt="" width="80" height="80" class="size-20 shrink-0 rounded-xl border border-line object-cover" />
              <span class="min-w-0">
                <span class="block truncate font-semibold">{{ l.title || 'Untitled draft' }}</span>
                <span class="mt-1 flex flex-wrap items-center gap-2">
                  <GradeBadge v-if="l.grade" :grade="l.grade" size="sm" :tooltip="false" />
                  <StatusPill :status="l.status" />
                  <StatusPill v-if="l.type === 'auction' && l.status === 'active'" status="live" />
                </span>
                <span class="label-mono mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted">
                  <span class="inline-flex items-center gap-1"><Eye class="size-3.5" aria-hidden="true" /> {{ l.views }} views</span>
                  <span class="inline-flex items-center gap-1"><Heart class="size-3.5" aria-hidden="true" /> {{ l.saves }} saves</span>
                  <span>Listed {{ formatDate(l.createdAt) }}</span>
                </span>
              </span>
            </RouterLink>
            <div class="flex items-center justify-between gap-4 sm:justify-end">
              <p class="text-lg font-bold sm:min-w-28 sm:text-right">
                {{ l.price ? formatMoney(l.price) : '—' }}
                <span v-if="l.type === 'auction'" class="block text-xs font-normal text-muted">{{ l.auction?.bidCount || 0 }} bids</span>
              </p>
              <div class="flex gap-1">
                <BaseButton v-if="l.status !== 'sold'" :to="`/dashboard/listings/${l.id}/edit`" variant="ghost" size="sm" icon-only :aria-label="`Edit ${l.title || 'draft'}`">
                  <Pencil class="size-4" aria-hidden="true" />
                </BaseButton>
                <BaseButton v-if="l.status === 'active'" variant="ghost" size="sm" icon-only :loading="busy === l.id" :aria-label="`Pause ${l.title}`" @click="setStatus(l, 'paused')">
                  <Pause class="size-4" aria-hidden="true" />
                </BaseButton>
                <BaseButton v-if="l.status === 'paused'" variant="ghost" size="sm" icon-only :loading="busy === l.id" :aria-label="`Activate ${l.title}`" @click="setStatus(l, 'active')">
                  <Play class="size-4" aria-hidden="true" />
                </BaseButton>
                <BaseButton v-if="l.status === 'sold'" to="/dashboard/orders?role=seller" variant="ghost" size="sm">View order</BaseButton>
                <BaseButton v-else variant="ghost" size="sm" icon-only :disabled="busy === l.id" :aria-label="`Delete ${l.title || 'draft'}`" @click="remove(l)">
                  <Trash2 class="size-4 text-danger-strong" aria-hidden="true" />
                </BaseButton>
              </div>
            </div>
          </li>
        </ul>
        <Pagination v-model="page" class="mt-8" :total="data.total" :page-size="PAGE_SIZE" />
      </template>
    </div>
  </div>
</template>
