<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { SlidersHorizontal, X, SearchX } from 'lucide-vue-next'
import { listingService } from '@/services/listingService'
import { useRequest } from '@/composables/useRequest'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { usePageMeta } from '@/composables/usePageMeta'
import { SEARCH_SCHEMA, SORT_OPTIONS, activeChips, removeChip, pageTitle } from '@/components/search/searchFilters'
import FilterPanel from '@/components/search/FilterPanel.vue'
import SearchBar from '@/components/layout/SearchBar.vue'
import ListingCard from '@/components/listing/ListingCard.vue'
import ListingCardSkeleton from '@/components/listing/ListingCardSkeleton.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import Pagination from '@/components/ui/Pagination.vue'

const PAGE_SIZE = 12

const route = useRoute()
const { filters, update, clear, activeCount } = useQueryFilters(SEARCH_SCHEMA)

const { data, loading, error, run } = useRequest(() => listingService.list({ ...filters.value, deviceType: filters.value.device, pageSize: PAGE_SIZE }))
watch(
  () => route.query,
  () => {
    if (route.path === '/search') run()
  },
  { immediate: true },
)

const title = computed(() => pageTitle(filters.value))
usePageMeta(() => (filters.value.q ? `Search: ${filters.value.q}` : title.value))

const chips = computed(() => activeChips(filters.value))
const total = computed(() => data.value?.total ?? 0)

const sort = computed({
  get: () => filters.value.sort,
  set: (value) => update({ sort: value }),
})

const resultsTop = ref(null)
const page = computed({
  get: () => filters.value.page,
  set: async (value) => {
    await update({ page: value })
    const top = resultsTop.value?.getBoundingClientRect().top + window.scrollY - 140
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  },
})

// Mobile bottom sheet edits a draft and applies it in one go.
const sheetOpen = ref(false)
const draft = ref(null)
function openSheet() {
  draft.value = JSON.parse(JSON.stringify(filters.value))
  sheetOpen.value = true
}
function applyDraft() {
  update(draft.value)
  sheetOpen.value = false
}
function clearDraft() {
  draft.value = { ...draft.value, device: [], brand: [], model: [], storage: [], grade: [], type: '', minPrice: null, maxPrice: null, faults: [], lock: [] }
}
</script>

<template>
  <div class="container-page py-6 lg:py-10">
    <div class="mb-5 lg:hidden"><SearchBar /></div>

    <header class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <p class="label-mono text-muted">( {{ filters.q ? 'Search results' : 'Shop' }} )</p>
        <h1 class="display mt-2 break-words text-[clamp(2.75rem,8vw,5.5rem)]">{{ title }}</h1>
        <p v-if="!error" class="label-mono mt-3 text-muted" aria-live="polite">
          <template v-if="loading && !data">Searching…</template>
          <template v-else>{{ total }} {{ total === 1 ? 'device' : 'devices' }}</template>
        </p>
      </div>
      <div class="flex w-full items-end gap-2 sm:w-auto">
        <BaseButton variant="outline" class="lg:hidden" @click="openSheet">
          <SlidersHorizontal class="size-4" aria-hidden="true" />
          Filters<span v-if="activeCount" class="ml-0.5 rounded-full bg-inverse px-1.5 text-xs text-inverse-fg">{{ activeCount }}</span>
        </BaseButton>
        <div class="min-w-0 flex-1 sm:w-56 sm:flex-none">
          <BaseSelect v-model="sort" label="Sort by" hide-label :options="SORT_OPTIONS" />
        </div>
      </div>
    </header>

    <div v-if="chips.length" class="mt-5 flex flex-wrap items-center gap-2">
      <button
        v-for="chip in chips"
        :key="`${chip.key}-${chip.value}`"
        type="button"
        class="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-surface pl-3 pr-2 text-sm font-medium hover:bg-surface-2"
        :aria-label="`Remove filter: ${chip.label}`"
        @click="update(removeChip(filters, chip))"
      >
        {{ chip.label }} <X class="size-3.5" aria-hidden="true" />
      </button>
      <button type="button" class="ml-1 text-sm font-semibold text-brand hover:underline" @click="clear()">Clear all</button>
    </div>

    <div class="mt-8 grid gap-10 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside class="hidden lg:block" aria-label="Filters">
        <FilterPanel :filters="filters" id-prefix="side" @change="update" />
      </aside>

      <section ref="resultsTop" aria-label="Results" :aria-busy="loading">
        <ErrorState v-if="error" :message="error.message" @retry="run" />
        <ul v-else-if="loading && !data" class="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
          <li v-for="i in 9" :key="i"><ListingCardSkeleton /></li>
        </ul>
        <EmptyState
          v-else-if="!data?.items.length"
          :icon="SearchX"
          title="No devices match"
          :message="activeCount || filters.q ? 'Try removing filters or searching for something broader.' : 'New devices are listed every day. Check back soon.'"
        >
          <div class="flex flex-wrap justify-center gap-3">
            <BaseButton v-if="activeCount" @click="clear()">Clear filters</BaseButton>
            <BaseButton v-if="filters.q" variant="outline" @click="update({ q: '' })">Clear search</BaseButton>
          </div>
        </EmptyState>
        <template v-else>
          <ul :class="['grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity md:grid-cols-3', loading && 'opacity-50']">
            <li v-for="(listing, i) in data.items" :key="listing.id"><ListingCard :listing="listing" :eager="i < 3" /></li>
          </ul>
          <Pagination v-model="page" class="mt-12" :total="data.total" :page-size="PAGE_SIZE" />
        </template>
      </section>
    </div>

    <BaseModal v-model:open="sheetOpen" variant="sheet" title="Filters">
      <FilterPanel v-if="draft" :filters="draft" id-prefix="sheet" @change="Object.assign(draft, $event)" />
      <template #footer>
        <BaseButton variant="ghost" @click="clearDraft">Clear</BaseButton>
        <BaseButton class="flex-1 sm:flex-none" @click="applyDraft">Show results</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>
