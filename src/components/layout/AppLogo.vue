<script setup>
defineProps({
  inverse: Boolean, // for dark brand panels
  compact: Boolean, // mark only
})
</script>

<template>
  <RouterLink to="/" class="inline-flex shrink-0 items-center gap-2.5" aria-label="ReDevice home">
    <span
      :class="[
        'relative flex size-9 items-center justify-center rounded-xl font-display text-xl leading-none',
        inverse ? 'bg-white text-[#0b0b0c]' : 'bg-inverse text-inverse-fg',
      ]"
      aria-hidden="true"
    >
      R
      <span class="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-highlight" />
    </span>
    <span v-if="!compact" :class="['text-lg font-bold tracking-tight', inverse ? 'text-white' : 'text-fg']">ReDevice</span>
  </RouterLink>
</template>
