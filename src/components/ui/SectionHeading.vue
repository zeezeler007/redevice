<script setup>
import { ArrowRight } from 'lucide-vue-next'

defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  id: { type: String, default: undefined },
  linkLabel: { type: String, default: '' },
  linkTo: { type: [String, Object], default: null },
  inverse: Boolean,
})
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
    <div class="max-w-3xl">
      <p v-if="eyebrow" :class="['label-mono', inverse ? 'text-white/60' : 'text-muted']">( {{ eyebrow }} )</p>
      <h2 :id="id" class="display mt-2 text-[clamp(2.5rem,6vw,4.75rem)]">{{ title }}</h2>
      <slot />
    </div>
    <RouterLink
      v-if="linkTo"
      :to="linkTo"
      :class="['group inline-flex items-center gap-1.5 whitespace-nowrap font-semibold', inverse ? 'text-white' : 'text-fg hover:text-brand']"
    >
      {{ linkLabel }}
      <ArrowRight class="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
    </RouterLink>
  </div>
</template>
