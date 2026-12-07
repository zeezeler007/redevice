<script setup>
// Horizontal, snap-scrolling row of listing cards with arrow buttons on desktop.
import { ref } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import ListingCard from './ListingCard.vue'
import ListingCardSkeleton from './ListingCardSkeleton.vue'

defineProps({
  listings: { type: Array, default: () => [] },
  loading: Boolean,
  label: { type: String, required: true },
})

const scroller = ref(null)

function scrollBy(direction) {
  const el = scroller.value
  if (el) el.scrollBy({ left: direction * el.clientWidth * 0.85, behavior: 'smooth' })
}
</script>

<template>
  <div class="relative">
    <ul
      ref="scroller"
      :aria-label="label"
      class="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0"
    >
      <template v-if="loading">
        <li v-for="i in 4" :key="i" class="w-[68%] shrink-0 snap-start sm:w-[42%] lg:w-[calc((100%-3rem)/4)]">
          <ListingCardSkeleton />
        </li>
      </template>
      <li
        v-for="listing in listings"
        v-else
        :key="listing.id"
        class="w-[68%] shrink-0 snap-start pt-1 sm:w-[42%] lg:w-[calc((100%-3rem)/4)]"
      >
        <ListingCard :listing="listing" />
      </li>
    </ul>
    <div v-if="!loading && listings.length > 4" class="pointer-events-none absolute -top-16 right-0 hidden gap-2 lg:flex">
      <button
        type="button"
        class="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-line bg-bg hover:bg-surface"
        :aria-label="`Scroll ${label} left`"
        @click="scrollBy(-1)"
      >
        <ChevronLeft class="size-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-line bg-bg hover:bg-surface"
        :aria-label="`Scroll ${label} right`"
        @click="scrollBy(1)"
      >
        <ChevronRight class="size-5" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
