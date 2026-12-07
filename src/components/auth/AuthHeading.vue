<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
})
</script>

<template>
  <header class="mb-7">
    <p v-if="eyebrow" class="label-mono text-muted">( {{ eyebrow }} )</p>
    <h1 class="display mt-2 text-[2.75rem] sm:text-5xl">{{ title }}</h1>
    <p v-if="subtitle || $slots.default" class="mt-3 text-muted">
      <slot>{{ subtitle }}</slot>
    </p>
  </header>
</template>
