<script setup>
import { Inbox } from 'lucide-vue-next'
import BaseButton from './BaseButton.vue'

defineProps({
  icon: { type: [Object, Function], default: () => Inbox },
  title: { type: String, required: true },
  message: { type: String, default: '' },
  actionLabel: { type: String, default: '' },
  actionTo: { type: [String, Object], default: null },
  compact: Boolean,
})

defineEmits(['action'])
</script>

<template>
  <div :class="['flex flex-col items-center text-center', compact ? 'gap-3 py-8' : 'gap-4 px-4 py-16']">
    <span class="flex size-14 items-center justify-center rounded-full bg-surface text-muted">
      <component :is="icon" class="size-6" aria-hidden="true" />
    </span>
    <div class="max-w-sm">
      <h3 class="text-lg font-semibold">{{ title }}</h3>
      <p v-if="message" class="mt-1 text-muted">{{ message }}</p>
    </div>
    <slot>
      <BaseButton v-if="actionLabel" :to="actionTo" @click="!actionTo && $emit('action')">{{ actionLabel }}</BaseButton>
    </slot>
  </div>
</template>
