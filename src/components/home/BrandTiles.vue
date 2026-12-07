<script setup>
import { ArrowUpRight } from 'lucide-vue-next'
import { BRANDS, modelsFor } from '@/config/catalog'
import { deviceArt } from '@/utils/deviceArt'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const COLOURS = { apple: 'Titanium', samsung: 'Purple', google: 'Blue', oneplus: 'Green', motorola: 'Black', xiaomi: 'White', lg: 'Red', hp: 'Silver', dell: 'Graphite', lenovo: 'Black' }
// Laptop-only brands show a laptop.
const tiles = BRANDS.map((b) => ({
  ...b,
  count: modelsFor(b.slug).length,
  art: deviceArt({ brand: b.slug, colour: COLOURS[b.slug], view: 'back', type: b.models.phone ? 'phone' : 'laptop' }),
}))
</script>

<template>
  <section class="container-page" aria-labelledby="brands-title">
    <SectionHeading id="brands-title" eyebrow="Shop by brand" title="Pick your make" link-label="All devices" link-to="/search" />
    <ul class="no-scrollbar -mx-4 mt-8 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
      <li v-for="brand in tiles" :key="brand.slug" class="w-[40%] shrink-0 snap-start sm:w-[28%] lg:w-auto">
        <RouterLink
          :to="`/search?brand=${brand.slug}`"
          class="group relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface p-4 transition hover:-translate-y-1 hover:border-fg/30"
        >
          <span class="flex items-start justify-between gap-2">
            <span class="display text-2xl sm:text-3xl">{{ brand.name }}</span>
            <ArrowUpRight class="size-5 shrink-0 text-muted transition group-hover:text-fg" aria-hidden="true" />
          </span>
          <span class="label-mono relative z-10 text-muted">{{ brand.count }} models</span>
          <img
            :src="brand.art"
            alt=""
            loading="lazy"
            width="200"
            height="200"
            class="pointer-events-none absolute -bottom-6 -right-8 w-[85%] rotate-12 opacity-90 mix-blend-multiply transition duration-500 group-hover:rotate-6 dark:mix-blend-normal dark:opacity-60"
          />
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
