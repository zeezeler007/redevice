<script setup>
import { computed, watch } from 'vue'
import { GRADES, GRADE_ORDER } from '@/config/grades'
import { NETWORK_LOCKS, FAULT_OPTIONS, rulesFor } from '@/config/catalog'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseCheckbox from '@/components/ui/BaseCheckbox.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'

const props = defineProps({
  form: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
})

const rules = computed(() => rulesFor(props.form.deviceType))

watch(
  () => props.form.batteryUnknown,
  (unknown) => {
    if (unknown) props.form.batteryHealth = ''
  },
)
</script>

<template>
  <div class="space-y-7">
    <fieldset>
      <legend class="text-sm font-medium">Grade <span class="text-danger" aria-hidden="true">*</span></legend>
      <p class="mt-1 text-sm text-muted">Be honest: buyers can dispute devices that are worse than their grade.</p>
      <div class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label v-for="g in GRADE_ORDER" :key="g" class="cursor-pointer">
          <input v-model="form.grade" type="radio" name="grade" :value="g" class="peer sr-only" :aria-invalid="errors.grade ? 'true' : undefined" />
          <span
            class="flex h-full flex-col gap-2 rounded-2xl border border-line p-4 transition peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:opacity-60 hover:border-fg/40"
          >
            <span class="flex items-center gap-2">
              <GradeBadge :grade="g" size="sm" :tooltip="false" />
              <span class="font-semibold">{{ GRADES[g].name }}</span>
            </span>
            <span class="text-sm text-muted">{{ GRADES[g].description }}</span>
          </span>
        </label>
      </div>
      <p v-if="errors.grade" class="mt-2 text-sm text-danger" role="alert">{{ errors.grade }}</p>
    </fieldset>

    <div class="grid gap-6 sm:grid-cols-2">
      <div class="space-y-3">
        <BaseInput
          v-model="form.batteryHealth"
          label="Battery health (%)"
          type="number"
          inputmode="numeric"
          min="0"
          max="100"
          mono
          :disabled="form.batteryUnknown"
          :helper="form.deviceType === 'laptop' ? 'Optional. macOS: System Settings → Battery. Windows: battery report.' : 'Settings → Battery → Battery Health on iPhone.'"
          :error="errors.batteryHealth"
        />
        <BaseCheckbox v-model="form.batteryUnknown" label="Unknown — the device doesn’t power on" />
      </div>

      <fieldset v-if="rules.networkLock">
        <legend class="text-sm font-medium">Network lock</legend>
        <div class="mt-2 space-y-2">
          <label v-for="n in NETWORK_LOCKS" :key="n.value" class="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
            <input v-model="form.networkLock" type="radio" name="networkLock" :value="n.value" class="size-4 accent-[var(--rd-brand)]" />
            <span class="text-sm font-medium">{{ n.label }}</span>
          </label>
        </div>
      </fieldset>
    </div>

    <fieldset>
      <legend class="text-sm font-medium">Faults</legend>
      <p class="mt-1 text-sm text-muted">Tick everything that applies. Required for Grade D and For parts.</p>
      <div class="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <BaseCheckbox v-for="f in FAULT_OPTIONS" :key="f" v-model="form.faults" :value="f" :label="f" />
      </div>
      <p v-if="errors.faults" class="mt-2 text-sm text-danger" role="alert">{{ errors.faults }}</p>
    </fieldset>

    <BaseTextarea
      v-model="form.description"
      label="Description"
      :rows="5"
      :maxlength="1000"
      placeholder="Where are the scratches? Has it been repaired? What’s included in the box?"
      helper="Mention any repairs, marks and what’s included."
      :error="errors.description"
      required
    />
  </div>
</template>
