<script setup>
import { Plus } from 'lucide-vue-next'
import { FAQS } from '@/content/faq'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const items = FAQS.filter((f) => f.featured).slice(0, 5)
</script>

<template>
  <section class="container-page" aria-labelledby="faq-title">
    <div class="grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
      <SectionHeading id="faq-title" eyebrow="FAQ" title="Questions, answered" link-label="All questions" link-to="/faq" />
      <div class="divide-y divide-line border-y border-line">
        <details v-for="item in items" :key="item.id" class="group">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
            {{ item.q }}
            <Plus class="size-5 shrink-0 transition group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p class="max-w-2xl pb-6 text-muted">{{ item.a }}</p>
        </details>
      </div>
    </div>
  </section>
</template>
