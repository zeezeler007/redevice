<script setup>
defineProps({
  variant: { type: String, default: 'block' }, // block | line | circle
  lines: { type: Number, default: 1 },
})
</script>

<template>
  <div v-if="variant === 'line'" class="flex flex-col gap-2" aria-hidden="true">
    <span
      v-for="i in lines"
      :key="i"
      :class="['block h-3.5 animate-pulse rounded-full bg-surface-2', i === lines && lines > 1 ? 'w-2/3' : 'w-full']"
    />
  </div>
  <span
    v-else
    :class="['block animate-pulse bg-surface-2', variant === 'circle' ? 'rounded-full' : 'rounded-2xl']"
    aria-hidden="true"
  />
</template>
