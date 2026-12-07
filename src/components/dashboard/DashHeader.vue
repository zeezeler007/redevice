<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
</script>

<template>
  <header class="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div class="min-w-0">
      <p v-if="eyebrow" class="label-mono text-muted">( {{ eyebrow }} )</p>
      <h1 class="display mt-2 break-words text-[clamp(2.5rem,6vw,4rem)]">{{ title }}</h1>
      <p v-if="description || $slots.description" class="mt-2 max-w-2xl text-muted">
        <slot name="description">{{ description }}</slot>
      </p>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap gap-2">
      <slot name="actions" />
    </div>
  </header>
</template>
