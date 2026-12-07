<script setup>
// Shared label / helper / error wrapper for form fields.
defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
  helper: { type: String, default: '' },
  error: { type: String, default: '' },
  required: Boolean,
  hideLabel: Boolean,
})
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <div v-if="label || $slots.labelEnd" class="flex items-center justify-between gap-3">
      <label :for="id" :class="['text-sm font-medium text-fg', hideLabel && 'sr-only']">
        {{ label }}<span v-if="required" class="text-danger" aria-hidden="true"> *</span>
      </label>
      <slot name="labelEnd" />
    </div>
    <slot />
    <p v-if="error" :id="`${id}-error`" class="text-sm text-danger" role="alert">{{ error }}</p>
    <p v-else-if="helper" :id="`${id}-helper`" class="text-sm text-muted">{{ helper }}</p>
  </div>
</template>
