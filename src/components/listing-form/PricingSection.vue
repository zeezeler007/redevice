<script setup>
import { computed, ref, watch } from 'vue'
import { Tag, Gavel, Sparkles } from 'lucide-vue-next'
import { priceGuideService } from '@/services/priceGuideService'
import { AUCTION_DURATIONS } from '@/config/auctions'
import { FEES, sellerFee, sellerPayout } from '@/config/fees'
import { formatMoney } from '@/utils/format'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

const props = defineProps({
  form: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
  showDuration: { type: Boolean, default: true },
})

const TYPES = [
  { value: 'buy_now', label: 'Buy now', text: 'Set a fixed price. Sells to the first buyer.', icon: Tag },
  { value: 'auction', label: 'Auction', text: 'Set a starting bid. Highest bidder wins.', icon: Gavel },
]

// ---- Suggested price from the price guide
const guide = ref(null)
const guideLoading = ref(false)
const guideKey = computed(() => [props.form.brand, props.form.model, props.form.grade, props.form.storage].join('|'))
watch(
  guideKey,
  async () => {
    const { brand, model, grade, storage } = props.form
    guide.value = null
    if (!brand || !model || !grade) return
    guideLoading.value = true
    try {
      guide.value = await priceGuideService.estimate({ brand, model, grade, storage: storage || undefined })
    } catch {
      guide.value = null
    } finally {
      guideLoading.value = false
    }
  },
  { immediate: true },
)

function useSuggested() {
  if (!guide.value) return
  if (props.form.type === 'auction') props.form.startPrice = Math.round((guide.value.low * 0.7) / 1000) * 1000
  else props.form.price = guide.value.median
}

const price = computed(() => Number(props.form.type === 'auction' ? props.form.startPrice : props.form.price) || 0)
</script>

<template>
  <div class="space-y-7">
    <fieldset>
      <legend class="text-sm font-medium">How do you want to sell?</legend>
      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <label v-for="t in TYPES" :key="t.value" class="cursor-pointer">
          <input v-model="form.type" type="radio" name="type" :value="t.value" class="peer sr-only" />
          <span class="flex h-full gap-3 rounded-2xl border border-line p-4 transition peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:opacity-60 hover:border-fg/40">
            <component :is="t.icon" class="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
            <span>
              <span class="block font-semibold">{{ t.label }}</span>
              <span class="block text-sm text-muted">{{ t.text }}</span>
            </span>
          </span>
        </label>
      </div>
    </fieldset>

    <div class="rounded-2xl bg-surface p-5" aria-live="polite">
      <p class="flex items-center gap-2 font-semibold"><Sparkles class="size-4 text-brand" aria-hidden="true" /> Suggested price</p>
      <BaseSkeleton v-if="guideLoading" class="mt-3 h-8 w-56" />
      <template v-else-if="guide">
        <p class="mt-2 text-2xl font-bold tracking-tight">{{ formatMoney(guide.low) }} – {{ formatMoney(guide.high) }}</p>
        <p class="mt-1 text-sm text-muted">Typical sale {{ formatMoney(guide.median) }}, from {{ guide.sampleSize }} recent sales of this model and grade.</p>
        <BaseButton variant="outline" size="sm" class="mt-3" @click="useSuggested">
          Use {{ formatMoney(form.type === 'auction' ? Math.round((guide.low * 0.7) / 1000) * 1000 : guide.median) }}
        </BaseButton>
      </template>
      <p v-else class="mt-2 text-sm text-muted">Choose the model and grade to see a suggested price.</p>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <template v-if="form.type === 'auction'">
        <BaseInput
          v-model="form.startPrice"
          label="Starting bid"
          type="number"
          inputmode="numeric"
          min="0"
          step="1000"
          mono
          helper="Lower starting bids attract more bidders."
          :error="errors.startPrice"
          required
        >
          <template #prefix><span class="font-mono text-sm">₦</span></template>
        </BaseInput>
        <BaseSelect v-if="showDuration" v-model="form.durationDays" label="Auction length" :options="AUCTION_DURATIONS" :error="errors.durationDays" />
      </template>
      <BaseInput
        v-else
        v-model="form.price"
        label="Price"
        type="number"
        inputmode="numeric"
        min="0"
        step="1000"
        mono
        :error="errors.price"
        required
      >
        <template #prefix><span class="font-mono text-sm">₦</span></template>
      </BaseInput>
    </div>

    <dl v-if="price" class="space-y-2 rounded-2xl border border-line p-5 text-sm">
      <div class="flex justify-between"><dt class="text-muted">{{ form.type === 'auction' ? 'If it sells at the starting bid' : 'Sale price' }}</dt><dd class="font-mono">{{ formatMoney(price) }}</dd></div>
      <div class="flex justify-between"><dt class="text-muted">Selling fee ({{ Math.round(FEES.sellerFeeRate * 100) }}%)</dt><dd class="font-mono">−{{ formatMoney(sellerFee(price)) }}</dd></div>
      <div class="flex justify-between border-t border-line pt-2 font-semibold"><dt>You receive</dt><dd class="font-mono">{{ formatMoney(sellerPayout(price)) }}</dd></div>
      <p class="pt-1 text-xs text-muted">Paid out when the buyer accepts the device. <RouterLink to="/fees" class="text-brand hover:underline">Fees & payouts</RouterLink></p>
    </dl>
  </div>
</template>
