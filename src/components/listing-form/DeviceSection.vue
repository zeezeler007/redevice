<script setup>
import { computed, ref, watch } from 'vue'
import { ShieldCheck, ShieldAlert, Lock, Smartphone, Tablet, Laptop } from 'lucide-vue-next'
import { DEVICE_TYPES, STORAGE_OPTIONS, RAM_OPTIONS, COLOUR_OPTIONS, brandsFor, modelsFor, rulesFor } from '@/config/catalog'
import { listingService } from '@/services/listingService'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const props = defineProps({
  form: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
})

const TYPE_ICONS = { phone: Smartphone, tablet: Tablet, laptop: Laptop }
const rules = computed(() => rulesFor(props.form.deviceType))
const brandOptions = computed(() => brandsFor(props.form.deviceType).map((b) => ({ value: b.slug, label: b.name })))
const modelOptions = computed(() => modelsFor(props.form.brand, props.form.deviceType))

// Changing type or brand clears choices that no longer fit.
watch(
  () => [props.form.deviceType, props.form.brand],
  () => {
    if (props.form.brand && !brandOptions.value.some((b) => b.value === props.form.brand)) props.form.brand = ''
    if (props.form.model && !modelOptions.value.includes(props.form.model)) props.form.model = ''
    if (!rules.value.ram) props.form.ram = ''
    if (!rules.value.networkLock) props.form.networkLock = null
    else if (!props.form.networkLock) props.form.networkLock = 'unlocked'
  },
)

// Editing the IMEI invalidates a previous check.
watch(
  () => props.form.imei,
  () => {
    if (!props.form.imeiLocked) props.form.imeiCheck = null
  },
)

const checking = ref(false)
const checkError = ref('')
async function checkImei() {
  checkError.value = ''
  const imei = props.form.imei.replace(/\s/g, '')
  props.form.imei = imei
  if (!/^\d{15}$/.test(imei)) {
    checkError.value = 'Enter the 15-digit IMEI (dial *#06# to find it).'
    return
  }
  checking.value = true
  try {
    const result = await listingService.checkImei(imei)
    props.form.imeiCheck = result
  } catch (err) {
    checkError.value = err.fieldErrors?.imei || err.message
  } finally {
    checking.value = false
  }
}

const imeiError = computed(() => checkError.value || props.errors.imei)
</script>

<template>
  <div class="space-y-6">
    <fieldset>
      <legend class="text-sm font-medium">What kind of device? <span class="text-danger" aria-hidden="true">*</span></legend>
      <div class="mt-2 grid grid-cols-3 gap-2">
        <label v-for="t in DEVICE_TYPES" :key="t.value" class="cursor-pointer">
          <input v-model="form.deviceType" type="radio" name="deviceType" :value="t.value" class="peer sr-only" :disabled="form.imeiLocked" />
          <span
            class="flex flex-col items-center gap-1.5 rounded-2xl border border-line px-3 py-4 text-sm font-semibold transition peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:cursor-not-allowed peer-disabled:opacity-60 hover:border-fg/40"
          >
            <component :is="TYPE_ICONS[t.value]" class="size-6" aria-hidden="true" />
            {{ t.singular }}
          </span>
        </label>
      </div>
      <p v-if="errors.deviceType" class="mt-2 text-sm text-danger" role="alert">{{ errors.deviceType }}</p>
    </fieldset>

    <div class="grid gap-4 sm:grid-cols-2">
      <BaseSelect v-model="form.brand" label="Brand" placeholder="Choose a brand" :options="brandOptions" :error="errors.brand" required />
      <BaseSelect
        v-model="form.model"
        label="Model"
        :placeholder="form.brand ? 'Choose a model' : 'Choose a brand first'"
        :options="modelOptions"
        :disabled="!form.brand"
        :error="errors.model"
        required
      />
    </div>

    <fieldset>
      <legend class="text-sm font-medium">Storage <span class="text-danger" aria-hidden="true">*</span></legend>
      <div class="mt-2 flex flex-wrap gap-2">
        <label v-for="s in STORAGE_OPTIONS" :key="s" class="cursor-pointer">
          <input v-model="form.storage" type="radio" name="storage" :value="s" class="peer sr-only" :aria-invalid="errors.storage ? 'true' : undefined" />
          <span
            class="inline-flex h-10 items-center rounded-full border border-line px-4 font-mono text-sm transition peer-checked:border-inverse peer-checked:bg-inverse peer-checked:text-inverse-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:opacity-50 hover:border-fg/50"
          >
            {{ s }}
          </span>
        </label>
      </div>
      <p v-if="errors.storage" class="mt-2 text-sm text-danger" role="alert">{{ errors.storage }}</p>
    </fieldset>

    <div class="grid gap-4 sm:grid-cols-2">
      <BaseSelect v-if="rules.ram" v-model="form.ram" label="RAM" placeholder="Choose RAM" :options="RAM_OPTIONS" :error="errors.ram" required />
      <BaseSelect v-model="form.colour" label="Colour" placeholder="Choose a colour" :options="COLOUR_OPTIONS" :error="errors.colour" required />
    </div>

    <div v-if="rules.imei !== 'none'">
      <template v-if="form.imeiLocked">
        <p class="text-sm font-medium">IMEI</p>
        <div class="mt-1.5 flex items-center gap-3 rounded-[var(--radius-field)] border border-line bg-surface px-4 py-3">
          <Lock class="size-4 shrink-0 text-muted" aria-hidden="true" />
          <span class="font-mono tracking-wider">{{ form.maskedImei }}</span>
          <span class="label-mono ml-auto inline-flex items-center gap-1 text-success"><ShieldCheck class="size-4" aria-hidden="true" /> Clean</span>
        </div>
        <p class="mt-1.5 text-sm text-muted">The IMEI can’t be changed after it has been checked. Contact support if it’s wrong.</p>
      </template>
      <template v-else>
        <div class="flex flex-col gap-2 sm:flex-row sm:items-start">
          <BaseInput
            v-model="form.imei"
            class="flex-1"
            :label="rules.imei === 'optional' ? 'IMEI (only if it takes a SIM card)' : 'IMEI'"
            mono
            inputmode="numeric"
            maxlength="15"
            autocomplete="off"
            placeholder="15 digits"
            helper="Dial *#06# on the phone, or look in Settings → About."
            :error="imeiError"
            :required="rules.imei === 'required'"
          />
          <BaseButton variant="inverse" size="lg" class="sm:mt-7" :loading="checking" @click="checkImei">Check IMEI</BaseButton>
        </div>
        <FormAlert v-if="form.imeiCheck?.status === 'clean'" tone="success" title="IMEI is clean" class="mt-3">
          <span class="font-mono">{{ form.imeiCheck.imei }}</span> · {{ form.imeiCheck.message }}
        </FormAlert>
        <FormAlert v-else-if="form.imeiCheck?.status === 'blacklisted'" title="IMEI is blacklisted" class="mt-3">
          <span class="inline-flex items-center gap-1"><ShieldAlert class="size-4" aria-hidden="true" /> {{ form.imeiCheck.message }}</span>
          Phones reported lost or stolen can’t be sold on ReDevice.
        </FormAlert>
      </template>
    </div>
  </div>
</template>
