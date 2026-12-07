<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, MapPin, Plus, SearchX, LoaderCircle } from 'lucide-vue-next'
import { listingService } from '@/services/listingService'
import { accountService } from '@/services/accountService'
import { useCheckoutStore } from '@/stores/checkout'
import { useAuthStore } from '@/stores/auth'
import { useForm } from '@/composables/useForm'
import { useToast } from '@/composables/useToast'
import { usePageMeta } from '@/composables/usePageMeta'
import { DELIVERY_OPTIONS, deliveryOption, orderTotals } from '@/config/fees'
import { NIGERIAN_STATES } from '@/config/locations'
import { USE_MOCKS } from '@/config/env'
import { formatMoney } from '@/utils/format'
import { coverPhoto } from '@/components/listing/listingMeta'
import MockPaystackModal from '@/components/checkout/MockPaystackModal.vue'
import EscrowExplainer from '@/components/listing/EscrowExplainer.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseCheckbox from '@/components/ui/BaseCheckbox.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const checkout = useCheckoutStore()
const toast = useToast()

usePageMeta('Checkout')

const listingId = computed(() => Number(route.params.listingId))
const listing = ref(null)
const addresses = ref([])
const loading = ref(true)
const loadError = ref(null)

// Why the listing can't be bought, if it can't.
const blocked = computed(() => {
  const l = listing.value
  if (!l) return null
  if (l.isOwner) return { title: 'This is your listing', message: 'You can’t buy your own device.' }
  if (l.type === 'auction') return { title: 'Auctions are paid after they end', message: 'Place a bid on the listing instead. The winner pays through escrow.' }
  if (l.status !== 'active') return { title: 'This device is no longer available', message: 'It has sold or been taken down. Similar devices are probably still for sale.' }
  return null
})

const EMPTY_ADDRESS = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '' }

const { values, errors, formError, submitting, handleSubmit } = useForm(
  { addressId: 'new', deliveryMethod: 'standard', saveAddress: true, ...EMPTY_ADDRESS },
  {
    validate: (v) => {
      const pickup = v.deliveryMethod === 'pickup'
      return {
        fullName: v.fullName.trim() ? '' : 'Enter the recipient’s name.',
        phone: /^\+?[\d\s()-]{7,20}$/.test(v.phone.trim()) ? '' : 'Enter a phone number the courier can call.',
        line1: pickup || v.line1.trim() ? '' : 'Enter the street address.',
        city: pickup || v.city.trim() ? '' : 'Enter the city or town.',
        state: pickup || v.state ? '' : 'Choose the state.',
      }
    },
    submit: async (v) => {
      paymentError.value = null
      try {
        await checkout.startPayment({
          listingId: listingId.value,
          deliveryMethod: v.deliveryMethod,
          deliveryAddress: { fullName: v.fullName.trim(), phone: v.phone.trim(), line1: v.line1.trim(), line2: v.line2.trim(), city: v.city.trim(), state: v.state },
          saveAddress: v.addressId === 'new' && v.saveAddress,
        })
      } catch (err) {
        if (err.code === 'listing_unavailable') {
          listing.value = { ...listing.value, status: 'sold' }
          return
        }
        throw err
      }
      // TODO(paystack): replace with Paystack inline JS — open PaystackPop with
      // checkout.payment.accessCode / reference and call onPaymentResult from its callbacks.
      if (USE_MOCKS) paystackOpen.value = true
    },
  },
)

// ---- Saved addresses
const selectedAddress = computed(() => addresses.value.find((a) => a.id === values.addressId))
watch(
  () => values.addressId,
  (id) => {
    const a = addresses.value.find((x) => x.id === id)
    Object.assign(values, a ? { fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 || '', city: a.city, state: a.state } : id === 'new' ? { ...EMPTY_ADDRESS, fullName: auth.user?.name || '', phone: auth.user?.phone || '' } : {})
  },
)

// Keep the draft for this listing while the user fills it in.
watch(values, (v) => checkout.saveDraft(listingId.value, v), { deep: true })

async function load() {
  loading.value = true
  loadError.value = null
  try {
    const [l, saved] = await Promise.all([listingService.get(listingId.value), accountService.addresses().catch(() => [])])
    listing.value = l
    addresses.value = saved
    const draft = checkout.drafts[listingId.value]
    if (draft) Object.assign(values, draft)
    else if (saved.length) values.addressId = saved[0].id
    else Object.assign(values, { fullName: auth.user?.name || '', phone: auth.user?.phone || '' })
  } catch (err) {
    loadError.value = err
  } finally {
    loading.value = false
  }
}
onMounted(() => {
  checkout.reset()
  load()
})

// ---- Totals
const delivery = computed(() => deliveryOption(values.deliveryMethod))
const totals = computed(() => (listing.value ? orderTotals(listing.value.price, delivery.value.price) : null))

// ---- Payment result
const paystackOpen = ref(false)
const verifying = ref(false)
const paymentError = ref(null) // { tone, title, message }

async function onPaymentResult(outcome) {
  verifying.value = true
  try {
    const result = await checkout.verifyPayment()
    if (result.status === 'success') {
      checkout.clearDraft(listingId.value)
      toast.success('Payment received', 'Your money is held safely in escrow.')
      router.replace(`/order/${result.order.id}/success`)
      return
    }
    paymentError.value = {
      failed: { tone: 'error', title: 'Payment failed', message: 'Your card wasn’t charged. Check your details or try another method.' },
      abandoned: { tone: 'info', title: 'Payment cancelled', message: 'Nothing was charged. Your details are saved, so you can pay when you’re ready.' },
      refunded: { tone: 'error', title: 'Someone else bought it first', message: 'This device sold while you were paying. Any charge has been refunded in full.' },
    }[result.status] || { tone: 'error', title: 'Payment not completed', message: `Status: ${result.status || outcome}` }
    if (result.status === 'refunded') listing.value = { ...listing.value, status: 'sold' }
  } catch (err) {
    paymentError.value = { tone: 'error', title: 'We couldn’t confirm your payment', message: `${err.message} If you were charged, it will show on your Orders page shortly.` }
  } finally {
    verifying.value = false
  }
}

const busy = computed(() => submitting.value || verifying.value)
</script>

<template>
  <div class="container-page py-6 lg:py-10">
    <div v-if="loading" class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]" aria-busy="true">
      <div class="space-y-4">
        <BaseSkeleton class="h-14 w-64" />
        <BaseSkeleton class="h-64 w-full" />
        <BaseSkeleton class="h-40 w-full" />
      </div>
      <BaseSkeleton class="h-96 w-full" />
    </div>

    <ErrorState v-else-if="loadError && loadError.status !== 404" :message="loadError.message" @retry="load" />

    <EmptyState
      v-else-if="loadError || blocked"
      :icon="SearchX"
      :title="blocked?.title || 'This listing isn’t available'"
      :message="blocked?.message || 'It may have been removed by the seller.'"
    >
      <div class="flex flex-wrap justify-center gap-3">
        <BaseButton v-if="listing" :to="`/listing/${listing.id}`" variant="outline">View listing</BaseButton>
        <BaseButton to="/search">Browse devices</BaseButton>
      </div>
    </EmptyState>

    <template v-else>
      <header class="mb-8">
        <p class="label-mono text-muted">( Secure checkout )</p>
        <h1 class="display mt-2 text-[clamp(2.75rem,7vw,4.5rem)]">Checkout</h1>
      </header>

      <form class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-12" novalidate @submit.prevent="handleSubmit">
        <!-- Left: delivery -->
        <div class="space-y-8">
          <FormAlert v-if="formError" class="-mb-2">{{ formError }}</FormAlert>

          <section aria-labelledby="method-title">
            <h2 id="method-title" class="text-xl font-bold">1. Delivery method</h2>
            <div class="mt-4 grid gap-3 sm:grid-cols-3">
              <label v-for="opt in DELIVERY_OPTIONS" :key="opt.id" class="cursor-pointer">
                <input v-model="values.deliveryMethod" type="radio" name="delivery" :value="opt.id" class="peer sr-only" />
                <span
                  class="flex h-full flex-col gap-1 rounded-2xl border border-line p-4 transition peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand hover:border-fg/40"
                >
                  <span class="font-semibold">{{ opt.label }}</span>
                  <span class="text-sm text-muted">{{ opt.detail }}</span>
                  <span class="mt-auto pt-2 font-mono text-sm font-bold">{{ opt.price ? formatMoney(opt.price) : 'Free' }}</span>
                </span>
              </label>
            </div>
          </section>

          <section aria-labelledby="address-title">
            <h2 id="address-title" class="text-xl font-bold">2. {{ values.deliveryMethod === 'pickup' ? 'Your contact details' : 'Delivery address' }}</h2>

            <div v-if="addresses.length && values.deliveryMethod !== 'pickup'" class="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Saved addresses">
              <label v-for="a in addresses" :key="a.id" class="cursor-pointer">
                <input v-model="values.addressId" type="radio" name="address" :value="a.id" class="peer sr-only" />
                <span class="flex h-full gap-3 rounded-2xl border border-line p-4 transition peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                  <MapPin class="mt-0.5 size-5 shrink-0 text-muted" aria-hidden="true" />
                  <span class="min-w-0 text-sm">
                    <span class="block font-semibold">{{ a.label }}</span>
                    <span class="block text-muted">{{ a.fullName }} · {{ a.phone }}</span>
                    <span class="block text-muted">{{ [a.line1, a.line2, a.city, a.state].filter(Boolean).join(', ') }}</span>
                  </span>
                </span>
              </label>
              <label class="cursor-pointer">
                <input v-model="values.addressId" type="radio" name="address" value="new" class="peer sr-only" />
                <span class="flex h-full items-center gap-3 rounded-2xl border border-dashed border-line p-4 font-semibold transition peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                  <Plus class="size-5 text-muted" aria-hidden="true" /> Use a new address
                </span>
              </label>
            </div>

            <div v-if="values.deliveryMethod === 'pickup' || !selectedAddress" class="mt-4 grid gap-4 sm:grid-cols-2">
              <BaseInput v-model="values.fullName" label="Full name" autocomplete="name" :error="errors.fullName" required />
              <BaseInput v-model="values.phone" label="Phone" type="tel" autocomplete="tel" placeholder="+234 803 000 0000" :error="errors.phone" required />
              <template v-if="values.deliveryMethod !== 'pickup'">
                <BaseInput v-model="values.line1" class="sm:col-span-2" label="Street address" autocomplete="address-line1" :error="errors.line1" required />
                <BaseInput v-model="values.line2" class="sm:col-span-2" label="Apartment, estate, landmark (optional)" autocomplete="address-line2" />
                <BaseInput v-model="values.city" label="City / town" autocomplete="address-level2" :error="errors.city" required />
                <BaseSelect v-model="values.state" label="State" placeholder="Choose a state" :options="NIGERIAN_STATES" :error="errors.state" required />
                <BaseCheckbox v-if="values.addressId === 'new'" v-model="values.saveAddress" class="sm:col-span-2" label="Save this address for next time" />
              </template>
              <p v-else class="text-sm text-muted sm:col-span-2">
                After you pay, message the seller from your order page to agree a safe, public meeting point. Only accept the device in the app once you’ve checked it.
              </p>
            </div>
            <div v-else-if="selectedAddress" class="mt-4">
              <BaseInput v-model="values.phone" label="Phone for the courier" type="tel" autocomplete="tel" :error="errors.phone" required />
            </div>
          </section>
        </div>

        <!-- Right: summary -->
        <aside class="lg:sticky lg:top-28 lg:self-start" aria-labelledby="summary-title">
          <div class="card bg-bg p-5 sm:p-6">
            <h2 id="summary-title" class="text-xl font-bold">Order summary</h2>
            <RouterLink :to="`/listing/${listing.id}`" class="mt-4 flex gap-4 rounded-2xl hover:bg-surface">
              <img :src="coverPhoto(listing)" alt="" width="80" height="80" class="size-20 shrink-0 rounded-xl border border-line object-cover" />
              <div class="min-w-0 py-1">
                <p class="font-semibold leading-snug">{{ listing.title }}</p>
                <GradeBadge :grade="listing.grade" size="sm" :tooltip="false" class="mt-2" />
              </div>
            </RouterLink>

            <dl class="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
              <div class="flex justify-between gap-4"><dt class="text-muted">Item price</dt><dd class="font-mono">{{ formatMoney(totals.amount) }}</dd></div>
              <div class="flex justify-between gap-4">
                <dt class="text-muted">Buyer protection <RouterLink to="/fees" class="text-brand hover:underline">(what’s this?)</RouterLink></dt>
                <dd class="font-mono">{{ formatMoney(totals.fees) }}</dd>
              </div>
              <div class="flex justify-between gap-4"><dt class="text-muted">{{ delivery.label }}</dt><dd class="font-mono">{{ totals.deliveryFee ? formatMoney(totals.deliveryFee) : 'Free' }}</dd></div>
              <div class="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                <dt class="font-semibold">Total</dt>
                <dd class="text-2xl font-bold tracking-tight">{{ formatMoney(totals.total) }}</dd>
              </div>
            </dl>

            <FormAlert v-if="paymentError" :tone="paymentError.tone" :title="paymentError.title" class="mt-5">{{ paymentError.message }}</FormAlert>

            <BaseButton type="submit" size="lg" block class="mt-5" :loading="busy">
              <Lock class="size-4" aria-hidden="true" />
              {{ paymentError ? 'Try payment again' : 'Pay with Paystack' }}
            </BaseButton>
            <p v-if="verifying" class="mt-3 flex items-center justify-center gap-2 text-sm text-muted" role="status">
              <LoaderCircle class="size-4 animate-spin" aria-hidden="true" /> Confirming your payment…
            </p>
            <p class="mt-3 text-center text-xs text-muted">Payments are processed securely by Paystack. ReDevice never sees your card details.</p>
          </div>
          <EscrowExplainer class="mt-4" />
        </aside>
      </form>

      <MockPaystackModal v-if="USE_MOCKS" v-model:open="paystackOpen" :payment="checkout.payment" @result="onPaymentResult" />
    </template>
  </div>
</template>
