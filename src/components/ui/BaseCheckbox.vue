<script setup>
import { computed, useAttrs, useId } from 'vue'
import { Check } from 'lucide-vue-next'

defineOptions({ inheritAttrs: false })

// class/style go on the wrapper (for layout); everything else goes on the control.
const attrs = useAttrs()
const controlAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

// Boolean, or an array when `value` is set (checkbox groups).
const model = defineModel({ type: [Boolean, Array], default: false })

const props = defineProps({
  label: { type: String, default: '' },
  description: { type: String, default: '' },
  value: { type: [String, Number], default: undefined },
  error: { type: String, default: '' },
  id: { type: String, default: '' },
})

const fieldId = props.id || useId()
</script>

<template>
  <div :class="['flex flex-col gap-1', attrs.class]" :style="attrs.style">
    <label :for="fieldId" class="group flex cursor-pointer items-start gap-3">
      <span class="relative mt-0.5 flex size-5 shrink-0 items-center justify-center">
        <input
          :id="fieldId"
          v-model="model"
          type="checkbox"
          :value="value"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? `${fieldId}-error` : description ? `${fieldId}-desc` : undefined"
          v-bind="controlAttrs"
          :class="[
            'peer size-5 appearance-none rounded-md border bg-bg transition checked:border-brand checked:bg-brand',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50',
            error ? 'border-danger' : 'border-muted/50 group-hover:border-fg',
          ]"
        />
        <Check class="pointer-events-none absolute size-3.5 text-brand-fg opacity-0 peer-checked:opacity-100" stroke-width="3" aria-hidden="true" />
      </span>
      <span class="text-sm leading-6">
        <slot>{{ label }}</slot>
        <span v-if="description" :id="`${fieldId}-desc`" class="block text-muted">{{ description }}</span>
      </span>
    </label>
    <p v-if="error" :id="`${fieldId}-error`" class="pl-8 text-sm text-danger" role="alert">{{ error }}</p>
  </div>
</template>
