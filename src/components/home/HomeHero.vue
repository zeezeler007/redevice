<script setup>
import { computed } from 'vue'
import { ShieldCheck, Lock } from 'lucide-vue-next'
import { formatMoney } from '@/utils/format'
import { deviceArt } from '@/utils/deviceArt'
import BaseButton from '@/components/ui/BaseButton.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

const props = defineProps({
  // Up to 3 listings for the collage; placeholders show while loading.
  listings: { type: Array, default: () => [] },
  loading: Boolean,
})

const FALLBACK = [
  { grade: 'A', brand: 'apple', colour: 'Titanium', view: 'front' },
  { grade: 'B', brand: 'samsung', colour: 'Green', view: 'back' },
  { grade: 'PARTS', brand: 'google', colour: 'Black', view: 'front', cracked: true },
]

const POSITIONS = [
  'left-0 top-4 w-[54%] -rotate-6 z-10',
  'right-0 top-[18%] w-[56%] rotate-[5deg] z-20',
  'left-[14%] bottom-0 w-[46%] -rotate-2 z-30',
]
// The middle card's bottom edge is covered by the front card, so its tag sits on top.
const TAG_POSITIONS = ['-bottom-3 left-3', '-top-3 right-3', '-bottom-3 left-3']

const items = computed(() =>
  FALLBACK.map((fallback, i) => {
    const listing = props.listings[i]
    return {
      key: listing?.id || `f${i}`,
      to: listing ? `/listing/${listing.id}` : `/search?grade=${fallback.grade}`,
      grade: listing?.grade || fallback.grade,
      price: listing?.price,
      title: listing?.title || '',
      image: listing?.photos?.[0] || deviceArt(fallback),
      position: POSITIONS[i],
      tag: TAG_POSITIONS[i],
    }
  }),
)
</script>

<template>
  <section class="container-page grid items-center gap-10 pb-12 pt-8 sm:pt-12 lg:grid-cols-[1.12fr_1fr] lg:gap-14 lg:pb-20 lg:pt-16" aria-labelledby="hero-title">
    <div>
      <p class="label-mono text-muted">( Used · Damaged · For parts )</p>
      <h1 id="hero-title" class="display isolate mt-4 text-[clamp(3.6rem,11vw,8.75rem)]">
        Any condition.<br />
        <span class="relative inline-block text-highlight-fg">
          <span class="absolute inset-x-[-0.06em] bottom-[0.02em] top-[0.04em] -z-10 bg-highlight" aria-hidden="true" />Honestly
        </span>
        graded.
      </h1>
      <p class="mt-6 max-w-xl text-lg text-muted sm:text-xl">
        Every IMEI is checked, and your payment is held until you accept the device.
      </p>
      <div class="mt-8 flex flex-wrap gap-3">
        <BaseButton to="/search" size="lg">Shop devices</BaseButton>
        <BaseButton to="/dashboard/listings/new" size="lg" variant="outline">Sell your phone</BaseButton>
      </div>
      <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-2">
        <li class="label-mono inline-flex items-center gap-2"><ShieldCheck class="size-4 text-success" aria-hidden="true" /> IMEI checked</li>
        <li class="label-mono inline-flex items-center gap-2"><Lock class="size-4 text-brand" aria-hidden="true" /> Escrow by Paystack</li>
      </ul>
    </div>

    <div class="relative mx-auto h-[340px] w-full max-w-[520px] sm:h-[460px] lg:h-[540px]" aria-label="Featured devices">
      <RouterLink
        v-for="item in items"
        :key="item.key"
        :to="item.to"
        :class="['group absolute block transition duration-300 hover:z-40 hover:rotate-0 hover:scale-[1.03]', item.position]"
        :aria-label="item.title ? `${item.title}, ${formatMoney(item.price)}` : `Browse grade ${item.grade}`"
      >
        <div class="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
          <img :src="item.image" alt="" width="400" height="400" class="aspect-square w-full object-cover" />
        </div>
        <div :class="['absolute flex items-center gap-1.5', item.tag]">
          <GradeBadge :grade="item.grade" size="sm" :tooltip="false" />
          <span v-if="item.price" class="rounded-full border border-line bg-bg px-2.5 py-1 text-sm font-bold leading-none">
            {{ formatMoney(item.price) }}
          </span>
          <BaseSkeleton v-else-if="loading" class="h-6 w-20 rounded-full!" />
        </div>
      </RouterLink>
    </div>
  </section>
</template>
