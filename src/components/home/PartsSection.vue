<script setup>
import { deviceArt } from '@/utils/deviceArt'
import BaseButton from '@/components/ui/BaseButton.vue'

const chips = [
  { label: 'Cracked', to: '/search?q=cracked' },
  { label: 'Water-damaged', to: { path: '/search', query: { faults: 'Water damage' } } },
  { label: 'Locked', to: '/search?lock=locked' },
  { label: 'For parts', to: '/search?grade=PARTS' },
]

const art = deviceArt({ brand: 'samsung', colour: 'Graphite', cracked: true, view: 'angle' })
</script>

<template>
  <section class="bg-night text-white" aria-labelledby="parts-title">
    <div class="container-page grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[1.3fr_1fr]">
      <div>
        <p class="label-mono text-white/60">( Damaged & parts )</p>
        <h2 id="parts-title" class="display mt-3 text-[clamp(3rem,8vw,6.5rem)]">
          Broken?<br /><span class="text-highlight">Still worth</span> something.
        </h2>
        <p class="mt-5 max-w-lg text-lg text-white/70">
          Cracked screens, water damage, dead batteries, locked phones. Repairers and parts hunters buy them every day.
        </p>
        <ul class="mt-7 flex flex-wrap gap-2">
          <li v-for="chip in chips" :key="chip.label">
            <RouterLink
              :to="chip.to"
              class="inline-flex h-10 items-center whitespace-nowrap rounded-full border border-white/25 px-5 text-sm font-semibold transition hover:bg-white hover:text-[#0b0b0c]"
            >
              {{ chip.label }}
            </RouterLink>
          </li>
        </ul>
        <div class="mt-8 flex flex-wrap gap-3">
          <BaseButton to="/dashboard/listings/new" variant="highlight" size="lg">Sell a broken phone</BaseButton>
          <RouterLink
            to="/search?grade=PARTS"
            class="inline-flex h-13 items-center whitespace-nowrap rounded-full border border-white/70 px-7 font-semibold transition hover:bg-white hover:text-[#0b0b0c]"
          >
            Shop parts phones
          </RouterLink>
        </div>
      </div>
      <div class="relative mx-auto w-full max-w-sm">
        <img :src="art" alt="" loading="lazy" width="400" height="400" class="w-full rounded-[var(--radius-card)] border border-night-line" />
        <span class="label-mono absolute -left-2 top-6 -rotate-6 rounded-full bg-grade-parts px-3 py-1.5 text-white">For parts</span>
        <span class="label-mono absolute -right-2 bottom-8 rotate-3 rounded-full bg-highlight px-3 py-1.5 text-highlight-fg">Still sells</span>
      </div>
    </div>
  </section>
</template>
