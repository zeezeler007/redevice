<script setup>
import { Clock } from 'lucide-vue-next'
import { useCountdown } from '@/composables/useCountdown'

const props = defineProps({
  endsAt: { type: String, required: true },
  size: { type: String, default: 'sm' }, // sm | lg
})

const { label, spoken, urgent, ended } = useCountdown(() => props.endsAt)
</script>

<template>
  <span
    role="timer"
    :aria-label="spoken"
    :class="[
      'label-mono inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-bold tabular-nums',
      size === 'lg' ? 'h-9 px-3.5 text-xs' : 'h-7 px-2.5 text-[10px]',
      ended ? 'bg-surface-2 text-muted' : urgent ? 'bg-danger-strong text-white' : 'bg-highlight text-highlight-fg',
    ]"
  >
    <Clock :class="size === 'lg' ? 'size-4' : 'size-3.5'" aria-hidden="true" />
    <span aria-hidden="true">{{ ended ? 'Ended' : label }}</span>
  </span>
</template>
