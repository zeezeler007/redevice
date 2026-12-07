<script setup>
import { computed, useId } from 'vue'
import { GRADES } from '@/config/grades'

const props = defineProps({
  grade: { type: String, required: true }, // A | B | C | D | PARTS
  size: { type: String, default: 'md' }, // sm | md | lg
  tooltip: { type: Boolean, default: true },
  showName: Boolean, // "Grade A · Like new"
})

const info = computed(() => GRADES[props.grade] || GRADES.C)
const tipId = useId()

const colors = {
  A: 'bg-grade-a',
  B: 'bg-grade-b',
  C: 'bg-grade-c',
  D: 'bg-grade-d',
  PARTS: 'bg-grade-parts',
}
const sizes = {
  sm: 'h-6 px-2 text-[10px]',
  md: 'h-7 px-2.5 text-[11px]',
  lg: 'h-9 px-3.5 text-xs',
}
</script>

<template>
  <span class="group/grade relative inline-flex">
    <span
      :tabindex="tooltip ? 0 : undefined"
      :aria-describedby="tooltip ? tipId : undefined"
      :class="[
        'label-mono inline-flex items-center gap-1 whitespace-nowrap rounded-full font-bold text-white',
        colors[grade] || colors.C,
        sizes[size],
      ]"
    >
      {{ info.label }}<template v-if="showName"> · {{ info.name }}</template>
    </span>
    <span
      v-if="tooltip"
      :id="tipId"
      role="tooltip"
      class="pointer-events-none invisible absolute left-0 top-full z-30 mt-2 w-60 rounded-2xl border border-line bg-bg p-3 text-left text-sm font-normal normal-case tracking-normal text-fg opacity-0 transition group-hover/grade:visible group-hover/grade:opacity-100 group-focus-within/grade:visible group-focus-within/grade:opacity-100"
    >
      <strong class="block font-semibold">{{ info.label }} — {{ info.name }}</strong>
      <span class="text-muted">{{ info.description }}</span>
    </span>
  </span>
</template>
