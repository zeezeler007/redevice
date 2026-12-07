<script setup>
import { computed, ref, watch } from 'vue'
import { listingService } from '@/services/listingService'
import { useRequest } from '@/composables/useRequest'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import ListingCard from '@/components/listing/ListingCard.vue'
import ListingCardSkeleton from '@/components/listing/ListingCardSkeleton.vue'

const TABS = [
  { id: 'new', label: 'Just listed', params: { sort: 'newest' } },
  { id: 'deals', label: 'Best deals', params: { sort: 'best_deals', type: 'buy_now' } },
  { id: 'grade-a', label: 'Grade A', params: { grade: 'A', sort: 'newest' } },
]

const active = ref(TABS[0].id)
const tab = computed(() => TABS.find((t) => t.id === active.value))
const cache = new Map()

const { data, loading, error, run } = useRequest(async (t) => {
  if (cache.has(t.id)) return cache.get(t.id)
  const res = await listingService.list({ ...t.params, pageSize: 8 })
  cache.set(t.id, res.items)
  return res.items
})

watch(tab, (t) => run(t), { immediate: true })

const viewAllLink = computed(() => ({ path: '/search', query: tab.value.params }))

// Arrow keys move between tabs (WAI-ARIA tabs pattern).
const tabRefs = ref([])
function onTabKey(e, index) {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const next = (index + step + TABS.length) % TABS.length
  active.value = TABS[next].id
  tabRefs.value[next]?.focus()
}
</script>

<template>
  <section class="container-page" aria-labelledby="featured-title">
    <SectionHeading id="featured-title" eyebrow="Featured" title="Fresh on ReDevice" link-label="View all" :link-to="viewAllLink" />

    <div role="tablist" aria-label="Featured listings" class="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
      <button
        v-for="(t, i) in TABS"
        :id="`tab-${t.id}`"
        :key="t.id"
        :ref="(el) => (tabRefs[i] = el)"
        type="button"
        role="tab"
        :aria-selected="active === t.id"
        aria-controls="featured-panel"
        :tabindex="active === t.id ? 0 : -1"
        :class="[
          'h-10 shrink-0 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition',
          active === t.id ? 'bg-inverse text-inverse-fg' : 'border border-line hover:bg-surface',
        ]"
        @click="active = t.id"
        @keydown="onTabKey($event, i)"
      >
        {{ t.label }}
      </button>
    </div>

    <div id="featured-panel" role="tabpanel" :aria-labelledby="`tab-${active}`" class="mt-6" :aria-busy="loading">
      <ErrorState v-if="error" compact @retry="run(tab)" />
      <ul v-else-if="loading" class="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        <li v-for="i in 8" :key="i"><ListingCardSkeleton /></li>
      </ul>
      <EmptyState
        v-else-if="!data?.length"
        compact
        title="Nothing here right now"
        message="New devices are listed every day. Check back soon."
        action-label="Browse all devices"
        action-to="/search"
      />
      <ul v-else class="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        <li v-for="(listing, i) in data" :key="listing.id"><ListingCard :listing="listing" :eager="i < 4" /></li>
      </ul>
    </div>
  </section>
</template>
