<script setup>
import { computed } from 'vue'
import { statusMeta } from '@/config/statuses'

const props = defineProps({
  status: { type: String, required: true },
  label: { type: String, default: '' }, // override the default label
})

const meta = computed(() => statusMeta(props.status))

// Text stays in the foreground color for contrast; the tone shows in the dot and tint.
const tones = {
  success: { dot: 'bg-success', bg: 'bg-success/10 border-success/25' },
  warning: { dot: 'bg-warning', bg: 'bg-warning/12 border-warning/30' },
  danger: { dot: 'bg-danger', bg: 'bg-danger/10 border-danger/25' },
  info: { dot: 'bg-brand', bg: 'bg-brand/10 border-brand/25' },
  highlight: { dot: 'bg-fg', bg: 'bg-highlight border-highlight text-highlight-fg' },
  neutral: { dot: 'bg-muted', bg: 'bg-surface border-line' },
}
const tone = computed(() => tones[meta.value.tone] || tones.neutral)
</script>

<template>
  <span :class="['label-mono inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px]', tone.bg]">
    <span :class="['size-1.5 shrink-0 rounded-full', tone.dot]" aria-hidden="true" />
    {{ label || meta.label }}
  </span>
</template>
