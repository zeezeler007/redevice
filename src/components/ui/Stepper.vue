<script setup>
import { computed } from 'vue'
import { Check } from 'lucide-vue-next'

const props = defineProps({
  steps: { type: Array, required: true }, // ['Device', 'Condition', …] or [{ label }]
  current: { type: Number, default: 0 }, // 0-based
})

const emit = defineEmits(['select'])

const labels = computed(() => props.steps.map((s) => (typeof s === 'string' ? s : s.label)))
const progress = computed(() => ((props.current + 1) / labels.value.length) * 100)
</script>

<template>
  <nav aria-label="Progress">
    <!-- Mobile: compact -->
    <div class="sm:hidden">
      <p class="label-mono text-muted">Step {{ current + 1 }} of {{ labels.length }}</p>
      <p class="mt-1 font-semibold">{{ labels[current] }}</p>
      <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div class="h-full rounded-full bg-brand transition-all duration-300" :style="{ width: `${progress}%` }" />
      </div>
    </div>

    <!-- Desktop -->
    <ol class="hidden items-center gap-2 sm:flex">
      <li v-for="(label, i) in labels" :key="label" class="flex min-w-0 flex-1 items-center gap-2 last:flex-none">
        <button
          type="button"
          :disabled="i >= current"
          :aria-current="i === current ? 'step' : undefined"
          class="group flex shrink-0 items-center gap-2.5 disabled:cursor-default"
          @click="emit('select', i)"
        >
          <span
            :class="[
              'flex size-8 items-center justify-center rounded-full font-mono text-xs font-bold transition',
              i < current && 'bg-brand text-brand-fg group-hover:bg-brand-hover',
              i === current && 'bg-inverse text-inverse-fg',
              i > current && 'border border-line text-muted',
            ]"
          >
            <Check v-if="i < current" class="size-4" stroke-width="3" aria-hidden="true" />
            <template v-else>{{ i + 1 }}</template>
          </span>
          <span :class="['whitespace-nowrap text-sm font-medium', i > current ? 'text-muted' : 'text-fg']">
            {{ label }}<span v-if="i < current" class="sr-only"> (completed)</span>
          </span>
        </button>
        <span v-if="i < labels.length - 1" :class="['h-px min-w-4 flex-1', i < current ? 'bg-brand' : 'bg-line']" aria-hidden="true" />
      </li>
    </ol>
  </nav>
</template>
