<script setup>
// Paid → Held in escrow → Shipped → Delivered → Accepted → Released,
// with Disputed / Refunded / Cancelled branches.
import { computed } from 'vue'
import { Check, CircleAlert, Undo2, X } from 'lucide-vue-next'
import { formatDate } from '@/utils/format'

const props = defineProps({
  status: { type: String, required: true },
  timeline: { type: Array, default: () => [] },
})

const STEPS = [
  { key: 'paid', label: 'Paid' },
  { key: 'escrow', label: 'Held in escrow' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'released', label: 'Released' },
]

// Which timeline entry dates each step.
const SOURCE = { paid: 'paid', escrow: 'paid', shipped: 'shipped', delivered: 'delivered', accepted: 'accepted', released: 'completed' }
const REACHED = { pending: -1, paid: 1, shipped: 2, delivered: 3, accepted: 4, completed: 5 }
const BRANCHES = {
  disputed: { label: 'Disputed', icon: CircleAlert, tone: 'bg-danger-strong text-white' },
  refunded: { label: 'Refunded', icon: Undo2, tone: 'bg-surface-2 text-fg' },
  cancelled: { label: 'Cancelled', icon: X, tone: 'bg-surface-2 text-fg' },
}

const dateOf = (status) => [...props.timeline].reverse().find((e) => e.status === status)?.at

// For branch states, the furthest normal step reached before the branch.
const reached = computed(() => {
  if (props.status in REACHED) return REACHED[props.status]
  return props.timeline.reduce((max, e) => Math.max(max, REACHED[e.status] ?? -1), -1)
})

const branch = computed(() => BRANCHES[props.status] || null)

const steps = computed(() =>
  STEPS.map((step, i) => ({
    ...step,
    done: i <= reached.value,
    // A completed order has no 'current' step: everything is done.
    current: !branch.value && i === reached.value && props.status !== 'completed',
    at: i <= reached.value ? dateOf(SOURCE[step.key]) : null,
  })),
)
</script>

<template>
  <div>
    <ol class="flex flex-col gap-0 md:flex-row md:items-start" aria-label="Escrow progress">
      <template v-for="(step, i) in steps" :key="step.key">
        <li
          :aria-current="step.current ? 'step' : undefined"
          class="relative flex gap-3 pb-6 last:pb-0 md:flex-1 md:flex-col md:items-center md:pb-0 md:text-center"
        >
          <!-- connector -->
          <span
            v-if="i < steps.length - 1"
            :class="[
              'absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 md:left-[calc(50%+1.25rem)] md:top-[15px] md:h-0.5 md:w-[calc(100%-2.5rem)]',
              steps[i + 1].done ? 'bg-brand' : 'bg-line',
            ]"
            aria-hidden="true"
          />
          <span
            :class="[
              'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-bold',
              step.current ? 'border-highlight bg-highlight text-highlight-fg ring-4 ring-highlight/30' : step.done ? 'border-brand bg-brand text-brand-fg' : 'border-line bg-bg text-muted',
            ]"
          >
            <Check v-if="step.done && !step.current" class="size-4" stroke-width="3" aria-hidden="true" />
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span class="md:mt-2">
            <span :class="['block text-sm font-semibold', !step.done && 'text-muted']">
              {{ step.label }}<span class="sr-only">{{ step.current ? ' (current)' : step.done ? ' (done)' : '' }}</span>
            </span>
            <span v-if="step.at" class="label-mono block text-[10px] text-muted">{{ formatDate(step.at, { day: 'numeric', month: 'short' }) }}</span>
          </span>
        </li>
      </template>
    </ol>

    <div v-if="branch" :class="['mt-5 flex items-center gap-3 rounded-2xl p-3.5', branch.tone]" role="status">
      <component :is="branch.icon" class="size-5 shrink-0" aria-hidden="true" />
      <span class="text-sm font-semibold">{{ branch.label }}</span>
      <span v-if="dateOf(status)" class="label-mono ml-auto text-[10px] opacity-80">{{ formatDate(dateOf(status)) }}</span>
    </div>
  </div>
</template>
