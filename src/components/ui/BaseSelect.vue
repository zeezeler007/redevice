<script setup>
import { computed, useAttrs, useId } from 'vue'
import { ChevronDown } from 'lucide-vue-next'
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
  // Strings, or { value, label, disabled }
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '' },
  helper: { type: String, default: '' },
  error: { type: String, default: '' },
  required: Boolean,
  hideLabel: Boolean,
  id: { type: String, default: '' },
})

const fieldId = props.id || useId()
const normalised = computed(() =>
  props.options.map((o) => (typeof o === 'object' ? o : { value: o, label: String(o) })),
)
</script>

<template>
  <FieldShell :class="attrs.class" :style="attrs.style" :id="fieldId" :label="label" :helper="helper" :error="error" :required="required" :hide-label="hideLabel">
    <div class="relative">
      <select
        :id="fieldId"
        v-model="model"
        :required="required"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy(fieldId, { error, helper })"
        v-bind="controlAttrs"
        :class="[fieldBase, fieldState(error), 'h-12 appearance-none pl-4 pr-11', model === '' && 'text-muted']"
      >
        <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
        <option v-for="o in normalised" :key="o.value" :value="o.value" :disabled="o.disabled" class="text-fg">
          {{ o.label }}
        </option>
      </select>
      <ChevronDown class="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
    </div>
  </FieldShell>
</template>
