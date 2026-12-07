<script setup>
import { computed, ref } from 'vue'
import { Eye, EyeOff } from 'lucide-vue-next'
import BaseInput from './BaseInput.vue'

defineOptions({ inheritAttrs: false })

const model = defineModel({ type: String, default: '' })

defineProps({
  label: { type: String, default: 'Password' },
  helper: { type: String, default: '' },
  error: { type: String, default: '' },
  required: Boolean,
  showStrength: Boolean,
})

const visible = ref(false)

const LEVELS = [
  { label: 'Weak', color: 'bg-danger' },
  { label: 'Fair', color: 'bg-warning' },
  { label: 'Good', color: 'bg-brand' },
  { label: 'Strong', color: 'bg-success' },
]

const strength = computed(() => {
  const v = model.value
  if (!v) return null
  let score = 0
  if (v.length >= 8) score++
  if (v.length >= 12) score++
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++
  if (/\d/.test(v)) score++
  if (/[^A-Za-z0-9]/.test(v)) score++
  // Anything under 8 characters is always "Weak".
  const level = v.length < 8 ? 1 : Math.min(4, Math.max(1, score))
  return { level, ...LEVELS[level - 1] }
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <BaseInput
      v-model="model"
      :type="visible ? 'text' : 'password'"
      :label="label"
      :helper="helper"
      :error="error"
      :required="required"
      v-bind="$attrs"
    >
      <template v-if="$slots.labelEnd" #labelEnd><slot name="labelEnd" /></template>
      <template #suffix>
        <button
          type="button"
          class="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg"
          :aria-label="visible ? 'Hide password' : 'Show password'"
          :aria-pressed="visible"
          @click="visible = !visible"
        >
          <EyeOff v-if="visible" class="size-4.5" aria-hidden="true" />
          <Eye v-else class="size-4.5" aria-hidden="true" />
        </button>
      </template>
    </BaseInput>
    <div v-if="showStrength && strength" class="flex items-center gap-3" aria-live="polite">
      <div class="flex flex-1 gap-1" aria-hidden="true">
        <span
          v-for="i in 4"
          :key="i"
          :class="['h-1.5 flex-1 rounded-full transition-colors', i <= strength.level ? strength.color : 'bg-line']"
        />
      </div>
      <span class="label-mono w-14 text-right text-muted">{{ strength.label }}</span>
    </div>
  </div>
</template>
