<script setup>
import { CircleAlert, CircleCheck, Info } from 'lucide-vue-next'

defineProps({
  tone: { type: String, default: 'error' }, // error | success | info
  title: { type: String, default: '' },
})

const styles = {
  error: { box: 'border-danger/30 bg-danger/8', icon: CircleAlert, iconClass: 'text-danger' },
  success: { box: 'border-success/30 bg-success/8', icon: CircleCheck, iconClass: 'text-success' },
  info: { box: 'border-brand/25 bg-brand-soft', icon: Info, iconClass: 'text-brand' },
}
</script>

<template>
  <div :role="tone === 'error' ? 'alert' : 'status'" :class="['flex gap-3 rounded-2xl border p-4 text-sm', styles[tone].box]">
    <component :is="styles[tone].icon" :class="['mt-0.5 size-5 shrink-0', styles[tone].iconClass]" aria-hidden="true" />
    <div class="min-w-0">
      <p v-if="title" class="font-semibold">{{ title }}</p>
      <div :class="title && 'mt-0.5 text-muted'"><slot /></div>
    </div>
  </div>
</template>
