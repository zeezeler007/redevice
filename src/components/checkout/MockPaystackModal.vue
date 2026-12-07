<script setup>
// Stand-in for the Paystack inline popup in mock mode. It records the chosen
// outcome with the mock API (as Paystack's servers would) and emits it.
// TODO(paystack): replace with Paystack inline JS — this whole component goes away.
import { computed, ref } from 'vue'
import { FlaskConical, Lock, CreditCard } from 'lucide-vue-next'
import { paymentService } from '@/services/paymentService'
import { formatMoney } from '@/utils/format'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const open = defineModel('open', { type: Boolean, default: false })

const props = defineProps({
  payment: { type: Object, default: null }, // { reference, amount, email }
})

const emit = defineEmits(['result'])

const busy = ref(null)
const amount = computed(() => formatMoney(props.payment?.amount || 0))

async function finish(outcome) {
  if (busy.value) return
  busy.value = outcome
  try {
    await paymentService.completeMockPayment(props.payment.reference, outcome)
  } finally {
    busy.value = null
    open.value = false
    emit('result', outcome)
  }
}

// Closing the popup (X / Escape / backdrop) is the same as cancelling.
function onClose() {
  if (!busy.value) emit('result', 'abandoned')
}
</script>

<template>
  <BaseModal v-model:open="open" size="sm" title="Pay with Paystack" @close="onClose">
    <div class="space-y-5">
      <p class="label-mono flex items-center justify-center gap-2 rounded-full bg-highlight px-3 py-2 text-center text-highlight-fg" role="note">
        <FlaskConical class="size-4" aria-hidden="true" /> Test mode — no real payment
      </p>

      <div class="rounded-2xl border border-line p-4 text-center">
        <p class="text-sm text-muted">{{ payment?.email }}</p>
        <p class="mt-1 text-3xl font-bold tracking-tight">{{ amount }}</p>
        <p class="label-mono mt-2 break-all text-[10px] text-muted">Ref · {{ payment?.reference }}</p>
      </div>

      <div class="flex items-center gap-3 rounded-2xl bg-surface p-3 text-sm text-muted">
        <CreditCard class="size-5 shrink-0" aria-hidden="true" />
        In live mode, Paystack shows card, bank transfer and USSD options here.
      </div>

      <div class="grid gap-2">
        <BaseButton size="lg" block :loading="busy === 'success'" :disabled="!!busy" @click="finish('success')">Pay successfully</BaseButton>
        <BaseButton size="lg" variant="danger" block :loading="busy === 'failed'" :disabled="!!busy" @click="finish('failed')">Fail payment</BaseButton>
        <BaseButton size="lg" variant="ghost" block :loading="busy === 'abandoned'" :disabled="!!busy" @click="finish('abandoned')">Cancel</BaseButton>
      </div>

      <p class="flex items-center justify-center gap-1.5 text-xs text-muted">
        <Lock class="size-3.5" aria-hidden="true" /> Simulated checkout for development
      </p>
    </div>
  </BaseModal>
</template>
