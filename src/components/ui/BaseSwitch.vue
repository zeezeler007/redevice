<script setup>
import { useId } from 'vue'

const model = defineModel({ type: Boolean, default: false })

defineProps({
  label: { type: String, required: true },
  description: { type: String, default: '' },
})

const id = useId()
</script>

<template>
  <div class="flex items-start justify-between gap-4">
    <div>
      <label :id="`${id}-label`" :for="id" class="cursor-pointer font-medium">{{ label }}</label>
      <p v-if="description" :id="`${id}-desc`" class="text-sm text-muted">{{ description }}</p>
    </div>
    <button
      :id="id"
      type="button"
      role="switch"
      :aria-checked="model"
      :aria-labelledby="`${id}-label`"
      :aria-describedby="description ? `${id}-desc` : undefined"
      :class="['relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors', model ? 'bg-brand' : 'bg-line']"
      @click="model = !model"
    >
      <span :class="['absolute top-1 size-5 rounded-full bg-white transition-all', model ? 'left-6' : 'left-1']" aria-hidden="true" />
    </button>
  </div>
</template>
