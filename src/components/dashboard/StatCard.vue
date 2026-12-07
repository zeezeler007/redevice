<script setup>
import { ArrowUpRight } from 'lucide-vue-next'

defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  icon: { type: [Object, Function], default: null },
  to: { type: [String, Object], default: null },
  highlight: Boolean,
})
</script>

<template>
  <component
    :is="to ? 'RouterLink' : 'div'"
    :to="to || undefined"
    :class="[
      'group flex flex-col justify-between gap-4 rounded-[var(--radius-card)] border p-4 transition sm:p-5',
      highlight ? 'border-highlight bg-highlight text-highlight-fg' : 'border-line bg-surface',
      to && 'hover:-translate-y-0.5 hover:border-fg/30',
    ]"
  >
    <span class="flex items-start justify-between gap-2">
      <span :class="['label-mono', highlight ? 'text-highlight-fg/75' : 'text-muted']">{{ label }}</span>
      <ArrowUpRight v-if="to" class="size-4 shrink-0 opacity-50 transition group-hover:opacity-100" aria-hidden="true" />
      <component :is="icon" v-else-if="icon" class="size-4 shrink-0 opacity-60" aria-hidden="true" />
    </span>
    <span class="whitespace-nowrap text-xl font-bold tracking-tight tabular-nums sm:text-2xl 2xl:text-[1.75rem]">{{ value }}</span>
  </component>
</template>
