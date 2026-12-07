<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { LoaderCircle } from 'lucide-vue-next'

const props = defineProps({
  variant: {
    type: String,
    default: 'primary', // primary | inverse | outline | ghost | danger | highlight
  },
  size: { type: String, default: 'md' }, // sm | md | lg
  to: { type: [String, Object], default: null },
  href: { type: String, default: null },
  type: { type: String, default: 'button' },
  loading: Boolean,
  disabled: Boolean,
  block: Boolean,
  iconOnly: Boolean,
})

const tag = computed(() => (props.to ? RouterLink : props.href ? 'a' : 'button'))
const isDisabled = computed(() => props.disabled || props.loading)

const variants = {
  primary: 'bg-brand text-brand-fg hover:bg-brand-hover',
  inverse: 'bg-inverse text-inverse-fg hover:opacity-85',
  outline: 'border border-fg/80 text-fg hover:bg-fg hover:text-bg',
  ghost: 'text-fg hover:bg-surface',
  danger: 'bg-danger-strong text-white hover:opacity-90',
  highlight: 'bg-highlight text-highlight-fg hover:brightness-95',
}

const sizes = {
  sm: 'h-9 px-4 text-sm gap-1.5',
  md: 'h-11 px-5 text-[15px] gap-2',
  lg: 'h-13 px-7 text-base gap-2',
}
const iconSizes = { sm: 'size-9', md: 'size-11', lg: 'size-13' }

const classes = computed(() => [
  'relative inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-semibold transition select-none',
  'disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
  variants[props.variant] || variants.primary,
  props.iconOnly ? iconSizes[props.size] : sizes[props.size],
  props.block && 'w-full',
])
</script>

<template>
  <component
    :is="tag"
    :to="to || undefined"
    :href="href || undefined"
    :type="tag === 'button' ? type : undefined"
    :disabled="tag === 'button' ? isDisabled : undefined"
    :aria-disabled="tag !== 'button' && isDisabled ? 'true' : undefined"
    :aria-busy="loading ? 'true' : undefined"
    :class="classes"
  >
    <span :class="['inline-flex items-center justify-center gap-[inherit]', loading && 'invisible']">
      <slot />
    </span>
    <LoaderCircle v-if="loading" class="absolute size-5 animate-spin" aria-hidden="true" />
    <span v-if="loading" class="sr-only">Loading</span>
  </component>
</template>
