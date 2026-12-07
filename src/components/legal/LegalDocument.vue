<script setup>
// Renders a legal page from a list of sections. Body copy is a clearly marked
// placeholder until the legal team supplies the real text.
// sections: [{ id, title, points?: string[], body?: string }]
import { Link } from 'lucide-vue-next'

defineProps({
  sections: { type: Array, required: true },
})

const PLACEHOLDER = '[PLACEHOLDER — legal team to supply]'
</script>

<template>
  <div class="space-y-12">
    <slot name="before" />
    <section v-for="(s, i) in sections" :key="s.id" :aria-labelledby="s.id">
      <h2 :id="s.id" :data-toc-label="s.title" class="group scroll-mt-36 text-2xl font-bold">
        <span class="label-mono mr-2 align-middle text-muted">{{ String(i + 1).padStart(2, '0') }}</span>{{ s.title }}
        <a :href="`#${s.id}`" class="ml-2 inline-flex align-middle text-muted opacity-0 transition group-hover:opacity-100 focus:opacity-100" :aria-label="`Link to ${s.title}`">
          <Link class="size-4" aria-hidden="true" />
        </a>
      </h2>
      <p v-if="s.body" class="mt-4 text-[17px] leading-relaxed">{{ s.body }}</p>
      <p class="mt-4 rounded-xl border border-dashed border-warning/60 bg-warning/8 px-4 py-3 font-mono text-sm text-muted">{{ PLACEHOLDER }}</p>
      <ul v-if="s.points" class="mt-4 space-y-3">
        <li v-for="point in s.points" :key="point" class="border-l-2 border-line pl-4">
          <p class="font-semibold">{{ point }}</p>
          <p class="mt-1 font-mono text-sm text-muted">{{ PLACEHOLDER }}</p>
        </li>
      </ul>
      <slot :name="s.id" />
    </section>
    <slot name="after" />
  </div>
</template>
