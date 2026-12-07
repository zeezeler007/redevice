<script setup>
import { ArrowRight } from 'lucide-vue-next'
import { GRADES, GRADE_ORDER } from '@/config/grades'
import { deviceArt } from '@/utils/deviceArt'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const ART = {
  A: { brand: 'apple', colour: 'Silver' },
  B: { brand: 'samsung', colour: 'Blue' },
  C: { brand: 'google', colour: 'Green', view: 'back' },
  D: { brand: 'oneplus', colour: 'Black', cracked: true },
  PARTS: { brand: 'apple', colour: 'Graphite', cracked: true, view: 'angle' },
}

const cards = GRADE_ORDER.map((g) => ({ grade: g, ...GRADES[g], art: deviceArt(ART[g]) }))
</script>

<template>
  <section class="container-page" aria-labelledby="grades-title">
    <SectionHeading id="grades-title" eyebrow="Honest grading" title="What each grade means">
      <p class="mt-3 max-w-xl text-muted">Every listing carries one of five grades, and every fault is spelled out. No “good condition” guesswork.</p>
    </SectionHeading>
    <ul class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <li v-for="card in cards" :key="card.grade">
        <!-- Compact row on phones, tall card from sm up. -->
        <RouterLink
          :to="`/search?grade=${card.grade}`"
          class="group grid h-full grid-cols-[76px_minmax(0,1fr)] items-start gap-x-4 gap-y-1.5 rounded-[var(--radius-card)] border border-line bg-surface p-4 transition hover:-translate-y-1 hover:border-fg/30 sm:flex sm:flex-col sm:p-5"
        >
          <img
            :src="card.art"
            alt=""
            loading="lazy"
            width="200"
            height="200"
            class="row-span-3 w-[76px] rounded-xl sm:order-2 sm:mx-auto sm:my-4 sm:w-32 sm:rounded-2xl"
          />
          <div class="flex items-center justify-between sm:order-1 sm:w-full">
            <GradeBadge :grade="card.grade" :tooltip="false" />
            <ArrowRight class="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden="true" />
          </div>
          <h3 class="display text-2xl sm:order-3">{{ card.name }}</h3>
          <p class="text-sm text-muted sm:order-4 sm:mt-1">{{ card.description }}</p>
        </RouterLink>
      </li>
    </ul>
  </section>
</template>
