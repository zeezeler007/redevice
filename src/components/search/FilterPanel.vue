<script setup>
// Stateless filter form: reads `filters`, emits a patch on every change.
import { computed, ref, watch } from 'vue'
import { DEVICE_TYPES, STORAGE_OPTIONS, NETWORK_LOCKS, FAULT_OPTIONS, brandsFor, modelsFor } from '@/config/catalog'
import { GRADES, GRADE_ORDER } from '@/config/grades'
import BaseCheckbox from '@/components/ui/BaseCheckbox.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'

const props = defineProps({
  filters: { type: Object, required: true },
  idPrefix: { type: String, default: 'f' },
})

const emit = defineEmits(['change'])

function toggle(key, value) {
  const list = props.filters[key]
  emit('change', { [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] })
}

// Two-way binding for checkbox groups.
const group = (key) =>
  computed({
    get: () => props.filters[key],
    set: (value) => {
      if (key === 'brand') {
        const allowed = value.flatMap((slug) => modelsFor(slug))
        emit('change', { brand: value, model: props.filters.model.filter((m) => allowed.includes(m)) })
      } else {
        emit('change', { [key]: value })
      }
    },
  })

const devices = group('device')
const brands = group('brand')
const models = group('model')
const grades = group('grade')
const faults = group('faults')
const locks = group('lock')

// Only brands/models that make the chosen device types.
const visibleBrands = computed(() => {
  const types = props.filters.device
  return types.length ? brandsFor().filter((b) => types.some((t) => b.models[t]?.length)) : brandsFor()
})
const modelsOf = (b) => {
  const types = props.filters.device
  return types.length ? types.flatMap((t) => b.models[t] || []) : modelsFor(b.slug)
}
const modelGroups = computed(() => visibleBrands.value.filter((b) => props.filters.brand.includes(b.slug)))

// Price inputs apply on blur / Enter rather than on every keystroke.
const minPrice = ref('')
const maxPrice = ref('')
watch(
  () => [props.filters.minPrice, props.filters.maxPrice],
  ([min, max]) => {
    minPrice.value = min ?? ''
    maxPrice.value = max ?? ''
  },
  { immediate: true },
)
function applyPrice() {
  const toNum = (v) => (v === '' || v === null ? null : Math.max(0, Math.round(Number(v)) || 0))
  let min = toNum(minPrice.value)
  let max = toNum(maxPrice.value)
  if (min !== null && max !== null && min > max) [min, max] = [max, min]
  if (min !== props.filters.minPrice || max !== props.filters.maxPrice) emit('change', { minPrice: min, maxPrice: max })
}

const typeOptions = [
  { value: '', label: 'All' },
  { value: 'buy_now', label: 'Buy now' },
  { value: 'auction', label: 'Auctions' },
]
</script>

<template>
  <div class="flex flex-col gap-7">
    <fieldset>
      <legend class="label-mono mb-3 text-muted">Listing type</legend>
      <div class="flex rounded-full border border-line p-1">
        <label v-for="opt in typeOptions" :key="opt.value" class="flex-1 cursor-pointer">
          <input
            type="radio"
            :name="`${idPrefix}-type`"
            :value="opt.value"
            :checked="filters.type === opt.value"
            class="peer sr-only"
            @change="emit('change', { type: opt.value })"
          />
          <span
            class="flex h-9 items-center justify-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition peer-checked:bg-inverse peer-checked:text-inverse-fg peer-focus-visible:outline-2 peer-focus-visible:outline-brand"
          >
            {{ opt.label }}
          </span>
        </label>
      </div>
    </fieldset>

    <fieldset>
      <legend class="label-mono mb-3 text-muted">Device type</legend>
      <div class="space-y-2.5">
        <BaseCheckbox v-for="t in DEVICE_TYPES" :id="`${idPrefix}-device-${t.value}`" :key="t.value" v-model="devices" :value="t.value" :label="t.label" />
      </div>
    </fieldset>

    <fieldset>
      <legend class="label-mono mb-3 text-muted">Brand</legend>
      <div class="space-y-2.5">
        <BaseCheckbox v-for="b in visibleBrands" :id="`${idPrefix}-brand-${b.slug}`" :key="b.slug" v-model="brands" :value="b.slug" :label="b.name" />
      </div>
    </fieldset>

    <fieldset v-if="modelGroups.length">
      <legend class="label-mono mb-3 text-muted">Model</legend>
      <div class="max-h-64 space-y-4 overflow-y-auto pr-1">
        <div v-for="b in modelGroups" :key="b.slug" class="space-y-2.5">
          <p v-if="modelGroups.length > 1" class="text-xs font-semibold text-muted">{{ b.name }}</p>
          <BaseCheckbox
            v-for="m in modelsOf(b)"
            :id="`${idPrefix}-model-${m.replace(/\W+/g, '-')}`"
            :key="m"
            v-model="models"
            :value="m"
            :label="m"
          />
        </div>
      </div>
    </fieldset>

    <fieldset>
      <legend class="label-mono mb-3 text-muted">Storage</legend>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="s in STORAGE_OPTIONS"
          :key="s"
          type="button"
          :aria-pressed="filters.storage.includes(s)"
          :class="[
            'h-9 rounded-full border px-3.5 font-mono text-xs transition',
            filters.storage.includes(s) ? 'border-inverse bg-inverse text-inverse-fg' : 'border-line hover:border-fg/50',
          ]"
          @click="toggle('storage', s)"
        >
          {{ s }}
        </button>
      </div>
    </fieldset>

    <fieldset>
      <legend class="label-mono mb-3 text-muted">Grade</legend>
      <div class="space-y-2.5">
        <BaseCheckbox v-for="g in GRADE_ORDER" :id="`${idPrefix}-grade-${g}`" :key="g" v-model="grades" :value="g">
          <span class="flex flex-wrap items-center gap-2">
            <GradeBadge :grade="g" size="sm" :tooltip="false" />
            <span class="text-muted">{{ GRADES[g].name }}</span>
          </span>
        </BaseCheckbox>
      </div>
    </fieldset>

    <fieldset>
      <legend class="label-mono mb-3 text-muted">Price (₦)</legend>
      <form class="grid grid-cols-2 gap-2" @submit.prevent="applyPrice">
        <label class="flex flex-col gap-1">
          <span class="text-xs text-muted">Min</span>
          <input
            v-model="minPrice"
            type="number"
            inputmode="numeric"
            min="0"
            step="1000"
            placeholder="0"
            class="h-11 w-full rounded-[var(--radius-field)] border border-line bg-bg px-3 font-mono text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
            @change="applyPrice"
          />
        </label>
        <label class="flex flex-col gap-1">
          <span class="text-xs text-muted">Max</span>
          <input
            v-model="maxPrice"
            type="number"
            inputmode="numeric"
            min="0"
            step="1000"
            placeholder="Any"
            class="h-11 w-full rounded-[var(--radius-field)] border border-line bg-bg px-3 font-mono text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
            @change="applyPrice"
          />
        </label>
      </form>
    </fieldset>

    <fieldset>
      <legend class="label-mono mb-3 text-muted">Faults</legend>
      <div class="space-y-2.5">
        <BaseCheckbox :id="`${idPrefix}-faults-none`" v-model="faults" value="none" label="No faults" />
        <BaseCheckbox :id="`${idPrefix}-faults-any`" v-model="faults" value="any" label="Has faults" />
        <details class="group pt-1" :open="filters.faults.some((f) => f !== 'none' && f !== 'any')">
          <summary class="cursor-pointer list-none text-sm font-semibold text-brand [&::-webkit-details-marker]:hidden">
            <span class="group-open:hidden">Specific faults…</span><span class="hidden group-open:inline">Hide specific faults</span>
          </summary>
          <div class="mt-3 space-y-2.5">
            <BaseCheckbox
              v-for="f in FAULT_OPTIONS"
              :id="`${idPrefix}-fault-${f.replace(/\W+/g, '-')}`"
              :key="f"
              v-model="faults"
              :value="f"
              :label="f"
            />
          </div>
        </details>
      </div>
    </fieldset>

    <fieldset>
      <legend class="label-mono mb-3 text-muted">Network</legend>
      <div class="space-y-2.5">
        <BaseCheckbox v-for="n in NETWORK_LOCKS" :id="`${idPrefix}-lock-${n.value}`" :key="n.value" v-model="locks" :value="n.value" :label="n.label" />
      </div>
    </fieldset>
  </div>
</template>
