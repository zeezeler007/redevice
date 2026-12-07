<script setup>
import { CircleAlert, RefreshCw } from 'lucide-vue-next'
import BaseButton from './BaseButton.vue'

defineProps({
  title: { type: String, default: 'Something went wrong' },
  message: { type: String, default: 'We couldn’t load this. Check your connection and try again.' },
  retrying: Boolean,
  compact: Boolean,
})

defineEmits(['retry'])
</script>

<template>
  <div role="alert" :class="['flex flex-col items-center text-center', compact ? 'gap-3 py-8' : 'gap-4 px-4 py-16']">
    <span class="flex size-14 items-center justify-center rounded-full bg-danger/10 text-danger">
      <CircleAlert class="size-6" aria-hidden="true" />
    </span>
    <div class="max-w-sm">
      <h3 class="text-lg font-semibold">{{ title }}</h3>
      <p class="mt-1 text-muted">{{ message }}</p>
    </div>
    <BaseButton variant="outline" :loading="retrying" @click="$emit('retry')">
      <RefreshCw class="size-4" aria-hidden="true" /> Try again
    </BaseButton>
  </div>
</template>
