<script setup>
import { computed, useAttrs, useId } from 'vue'
import FieldShell from './FieldShell.vue'
import { fieldBase, fieldState, describedBy } from './fieldClasses'

defineOptions({ inheritAttrs: false })

// class/style go on the wrapper (for layout); everything else goes on the control.
const attrs = useAttrs()
const controlAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})

const model = defineModel({ type: [String, Number], default: '' })

const props = defineProps({
  label: { type: String, default: '' },
  type: { type: String, default: 'text' },
  helper: { type: String, default: '' },
  error: { type: String, default: '' },
  required: Boolean,
  hideLabel: Boolean,
  id: { type: String, default: '' },
  mono: Boolean,
})

const fieldId = props.id || useId()
</script>

<template>
  <FieldShell :class="attrs.class" :style="attrs.style" :id="fieldId" :label="label" :helper="helper" :error="error" :required="required" :hide-label="hideLabel">
    <template v-if="$slots.labelEnd" #labelEnd><slot name="labelEnd" /></template>
    <div class="relative">
      <span v-if="$slots.prefix" class="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-muted">
        <slot name="prefix" />
      </span>
      <input
        :id="fieldId"
        v-model="model"
        :type="type"
        :required="required"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy(fieldId, { error, helper })"
        v-bind="controlAttrs"
        :class="[
          fieldBase,
          fieldState(error),
          'h-12 px-4',
          $slots.prefix && 'pl-11',
          $slots.suffix && 'pr-12',
          mono && 'font-mono tracking-wider',
        ]"
      />
      <span v-if="$slots.suffix" class="absolute inset-y-0 right-1.5 flex items-center">
        <slot name="suffix" />
      </span>
    </div>
  </FieldShell>
</template>
