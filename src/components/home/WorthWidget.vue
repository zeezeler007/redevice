<script setup>
import { computed, ref, watch } from 'vue'
import { Calculator } from 'lucide-vue-next'
import { DEVICE_TYPES, STORAGE_OPTIONS, brandsFor, modelsFor } from '@/config/catalog'
import { GRADES, GRADE_ORDER } from '@/config/grades'
import { priceGuideService } from '@/services/priceGuideService'
import { formatMoney } from '@/utils/format'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const form = ref({ deviceType: 'phone', brand: '', model: '', storage: '128GB', grade: '' })
const errors = ref({})
const result = ref(null)
const loading = ref(false)
const failure = ref(null)

const brandOptions = computed(() => brandsFor(form.value.deviceType).map((b) => ({ value: b.slug, label: b.name })))
const modelOptions = computed(() => modelsFor(form.value.brand, form.value.deviceType))

watch(
  () => form.value.deviceType,
  () => {
    if (!brandOptions.value.some((b) => b.value === form.value.brand)) form.value.brand = ''
  },
)
watch(
  () => [form.value.deviceType, form.value.brand],
  () => {
    form.value.model = ''
    result.value = null
  },
)

async function estimate() {
  errors.value = {}
  if (!form.value.brand) errors.value.brand = 'Choose a brand.'
  if (!form.value.model) errors.value.model = 'Choose a model.'
  if (!form.value.grade) errors.value.grade = 'Choose a condition.'
  if (Object.keys(errors.value).length) return

  loading.value = true
  failure.value = null
  try {
    result.value = await priceGuideService.estimate(form.value)
  } catch (err) {
    if (Object.keys(err.fieldErrors || {}).length) errors.value = err.fieldErrors
    else failure.value = err
  } finally {
    loading.value = false
  }
}

const sellLink = computed(() => ({
  path: '/dashboard/listings/new',
  query: { brand: form.value.brand, model: form.value.model, grade: form.value.grade },
}))
</script>

<template>
  <section id="worth" class="container-page scroll-mt-32" aria-labelledby="worth-title">
    <div class="grid gap-8 rounded-[var(--radius-card)] border border-line p-5 sm:p-8 lg:grid-cols-[1fr_1fr] lg:p-12">
      <div>
        <SectionHeading id="worth-title" eyebrow="Price guide" title="What’s my phone worth?">
          <p class="mt-3 max-w-md text-muted">Pick your device and its condition. We’ll estimate a fair price from recent ReDevice sales.</p>
        </SectionHeading>

        <form class="mt-8 space-y-5" novalidate @submit.prevent="estimate">
          <BaseSelect v-model="form.deviceType" label="Device" :options="DEVICE_TYPES.map((t) => ({ value: t.value, label: t.singular }))" />
          <div class="grid gap-4 sm:grid-cols-2">
            <BaseSelect v-model="form.brand" label="Brand" placeholder="Choose a brand" :options="brandOptions" :error="errors.brand" />
            <BaseSelect
              v-model="form.model"
              label="Model"
              :placeholder="form.brand ? 'Choose a model' : 'Choose a brand first'"
              :options="modelOptions"
              :disabled="!form.brand"
              :error="errors.model"
            />
          </div>
          <BaseSelect v-model="form.storage" label="Storage" :options="STORAGE_OPTIONS" />
          <fieldset>
            <legend class="text-sm font-medium">Condition</legend>
            <div class="mt-2 flex flex-wrap gap-2">
              <label v-for="g in GRADE_ORDER" :key="g" class="cursor-pointer">
                <input v-model="form.grade" type="radio" name="worth-grade" :value="g" class="peer sr-only" />
                <span
                  class="inline-flex h-10 items-center whitespace-nowrap rounded-full border border-line px-4 text-sm font-medium transition peer-checked:border-inverse peer-checked:bg-inverse peer-checked:text-inverse-fg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand hover:border-fg/50"
                >
                  {{ GRADES[g].label }}
                </span>
              </label>
            </div>
            <p v-if="form.grade" class="mt-2 text-sm text-muted">{{ GRADES[form.grade].description }}</p>
            <p v-if="errors.grade" class="mt-2 text-sm text-danger" role="alert">{{ errors.grade }}</p>
          </fieldset>
          <BaseButton type="submit" size="lg" :loading="loading">Get estimate</BaseButton>
        </form>
      </div>

      <div class="flex flex-col justify-center rounded-[var(--radius-card)] bg-surface p-6 sm:p-8" aria-live="polite">
        <ErrorState v-if="failure" compact message="We couldn’t get an estimate right now." @retry="estimate" />
        <template v-else-if="result">
          <p class="label-mono text-muted">( Estimated value )</p>
          <p class="display mt-3 text-[clamp(2.75rem,6vw,4.5rem)]">
            {{ formatMoney(result.low) }}<span class="text-muted"> – </span>{{ formatMoney(result.high) }}
          </p>
          <p class="mt-3 text-muted">
            {{ result.model }} · {{ result.storage }} · {{ GRADES[result.grade].label }}. Typical sale price
            <strong class="text-fg">{{ formatMoney(result.median) }}</strong>, based on {{ result.sampleSize }} recent sales.
          </p>
          <div class="mt-6 flex flex-wrap gap-3">
            <BaseButton :to="sellLink">List it now</BaseButton>
            <BaseButton :to="{ path: '/search', query: { brand: result.brand, model: result.model } }" variant="outline">See similar listings</BaseButton>
          </div>
        </template>
        <div v-else class="flex flex-col items-center gap-3 py-8 text-center">
          <span class="flex size-14 items-center justify-center rounded-full bg-bg text-muted">
            <Calculator class="size-6" aria-hidden="true" />
          </span>
          <p class="max-w-xs text-muted">Your estimate will appear here. It’s free and you don’t need an account.</p>
        </div>
      </div>
    </div>
  </section>
</template>
