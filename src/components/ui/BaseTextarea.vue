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

const model = defineModel({ type: String, default: '' })

const props = defineProps({
  label: { type: String, default: '' },
  helper: { type: String, default: '' },
  error: { type: String, default: '' },
  rows: { type: Number, default: 4 },
  maxlength: { type: Number, default: null },
  required: Boolean,
  hideLabel: Boolean,
  id: { type: String, default: '' },
})

const fieldId = props.id || useId()
</script>

<template>
  <FieldShell :class="attrs.class" :style="attrs.style" :id="fieldId" :label="label" :helper="helper" :error="error" :required="required" :hide-label="hideLabel">
    <template v-if="maxlength" #labelEnd>
      <span class="label-mono text-muted" aria-hidden="true">{{ model.length }}/{{ maxlength }}</span>
    </template>
    <textarea
      :id="fieldId"
      v-model="model"
      :rows="rows"
      :maxlength="maxlength || undefined"
      :required="required"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy(fieldId, { error, helper })"
      v-bind="controlAttrs"
      :class="[fieldBase, fieldState(error), 'resize-y px-4 py-3 leading-relaxed']"
    />
  </FieldShell>
</template>
