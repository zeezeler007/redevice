<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ArrowLeft, Truck, PackageCheck, BadgeCheck, Scale, MapPin, Copy, MessageCircle } from 'lucide-vue-next'
import { useOrdersStore } from '@/stores/orders'
import { useStartConversation } from '@/stores/messages'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { usePageMeta } from '@/composables/usePageMeta'
import { useCountdown } from '@/composables/useCountdown'
import { useForm } from '@/composables/useForm'
import { INSPECTION_WINDOW, deliveryOption } from '@/config/fees'
import { CARRIERS } from '@/config/locations'
import { formatMoney, formatDateTime, initials, orderNumber } from '@/utils/format'
import EscrowTimeline from '@/components/listing/EscrowTimeline.vue'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const store = useOrdersStore()
const { current: order, loading, error, acting } = storeToRefs(store)
const toast = useToast()
const { start: startConversation, starting } = useStartConversation()
const confirm = useConfirm()

watch(() => route.params.id, (id) => id && route.name === 'order' && store.load(String(id)), { immediate: true })
usePageMeta(() => (order.value ? `Order ${orderNumber(order.value.id)}` : 'Order details'))

const isBuyer = computed(() => order.value?.role === 'buyer')
const other = computed(() => (isBuyer.value ? order.value?.seller : order.value?.buyer))
const delivery = computed(() => order.value && deliveryOption(order.value.deliveryMethod))
// Time left in the buyer's inspection window (after delivery).
const { label: inspectionLeft, ended: inspectionEnded } = useCountdown(() => order.value?.inspectionExpiresAt || 0)
const showInspection = computed(() => order.value?.status === 'delivered' && order.value.inspectionExpiresAt)

const canDispute = computed(() => isBuyer.value && !order.value?.disputeId && ['paid', 'shipped', 'delivered'].includes(order.value?.status))

// What the viewer should know right now.
const banner = computed(() => {
  const o = order.value
  if (!o) return null
  const map = isBuyer.value
    ? {
        paid: ['info', 'Waiting for the seller to ship', 'Your money is held in escrow. The seller has 2 business days to ship.'],
        shipped: ['info', 'On its way', 'Confirm delivery when it arrives, then inspect the device.'],
        delivered: ['info', 'Inspect your device', `Check it matches the listing, then accept it within ${INSPECTION_WINDOW} of delivery. If something’s wrong, open a dispute instead. After that it’s accepted automatically.`],
        completed: ['success', 'Order complete', 'You accepted the device and the seller has been paid.'],
        disputed: ['error', 'Dispute open', 'The payment is frozen while the dispute is resolved.'],
        refunded: ['success', 'Refunded', 'Your money has been returned to your original payment method.'],
      }
    : {
        paid: ['info', 'Ship this order', 'The buyer has paid and the money is in escrow. Ship within 2 business days and add tracking.'],
        shipped: ['info', 'Shipped', 'You’ll be paid when the buyer accepts the device.'],
        delivered: ['info', 'Delivered', `The buyer has ${INSPECTION_WINDOW} to accept or dispute. Funds release automatically after that.`],
        completed: ['success', 'Paid out', 'The buyer accepted. The sale is in your available balance.'],
        disputed: ['error', 'Dispute open', 'Respond in the dispute thread. The payment is frozen until it’s resolved.'],
        refunded: ['info', 'Refunded to the buyer', 'This order was refunded after a dispute.'],
      }
  const entry = map[o.status]
  return entry && { tone: entry[0], title: entry[1], text: entry[2] }
})

// ---- Seller: mark as shipped
const shipOpen = ref(false)
const shipForm = useForm(
  { carrier: CARRIERS[0], trackingNumber: '' },
  {
    validate: (v) => ({ trackingNumber: v.trackingNumber.trim().length < 6 ? 'Enter the tracking number from the courier’s receipt.' : '' }),
    submit: async (v) => {
      await store.ship({ carrier: v.carrier, trackingNumber: v.trackingNumber.trim() })
      shipOpen.value = false
      toast.success('Marked as shipped', 'We’ve sent the tracking number to the buyer.')
    },
  },
)

// ---- Buyer: confirm delivery, accept
async function run(action, success) {
  try {
    await action()
    toast.success(...success)
  } catch (err) {
    toast.error('Something went wrong', err.message)
    if (err.status === 409) store.load(order.value.id)
  }
}

async function confirmDelivery() {
  const ok = await confirm({ title: 'Has it arrived?', message: 'Confirm only once the device is in your hands. You’ll then have time to inspect it.', confirmText: 'Yes, it arrived' })
  if (ok) run(store.confirmDelivery, ['Delivery confirmed', `Inspect the device and accept it within ${INSPECTION_WINDOW}.`])
}

async function accept() {
  const ok = await confirm({
    title: 'Accept this device?',
    message: `This releases ${formatMoney(order.value.amount)} to the seller. You won’t be able to open a dispute afterwards.`,
    confirmText: 'Accept and release payment',
  })
  if (ok) run(store.accept, ['Device accepted', 'The seller has been paid. Enjoy your phone!'])
}

async function copyTracking() {
  try {
    await navigator.clipboard.writeText(order.value.trackingNumber)
    toast.success('Tracking number copied')
  } catch {
    toast.info(order.value.trackingNumber)
  }
}
</script>

<template>
  <div>
    <RouterLink :to="{ path: '/dashboard/orders', query: order && !isBuyer ? { role: 'seller' } : {} }" class="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
      <ArrowLeft class="size-4" aria-hidden="true" /> All orders
    </RouterLink>

    <div v-if="loading && !order" class="space-y-5" aria-busy="true">
      <BaseSkeleton class="h-16 w-1/2" />
      <BaseSkeleton class="h-32 w-full" />
      <BaseSkeleton class="h-48 w-full" />
    </div>
    <EmptyState v-else-if="error?.status === 404 || error?.status === 403" title="Order not found" message="It doesn’t exist, or it isn’t one of yours." action-label="Back to orders" action-to="/dashboard/orders" />
    <ErrorState v-else-if="error" :message="error.message" @retry="store.load(route.params.id)" />

    <template v-else-if="order">
      <DashHeader :eyebrow="isBuyer ? 'Purchase' : 'Sale'" :title="orderNumber(order.id)">
        <template #description>
          <span class="flex flex-wrap items-center gap-2">
            <StatusPill :status="order.status" />
            <span class="label-mono text-muted">Placed {{ formatDateTime(order.createdAt) }}</span>
          </span>
        </template>
        <template #actions>
          <BaseButton v-if="!isBuyer && order.status === 'paid'" @click="shipOpen = true"><Truck class="size-4" aria-hidden="true" /> Mark as shipped</BaseButton>
          <BaseButton v-if="isBuyer && order.status === 'shipped'" variant="outline" :loading="acting === 'confirm'" @click="confirmDelivery">
            <PackageCheck class="size-4" aria-hidden="true" /> Confirm delivery
          </BaseButton>
          <BaseButton v-if="isBuyer && ['shipped', 'delivered'].includes(order.status)" :loading="acting === 'accept'" @click="accept">
            <BadgeCheck class="size-4" aria-hidden="true" /> Accept device
          </BaseButton>
          <BaseButton v-if="canDispute" variant="ghost" :to="{ path: '/dispute/new', query: { orderId: order.id } }">
            <Scale class="size-4" aria-hidden="true" /> Open dispute
          </BaseButton>
          <BaseButton v-if="order.disputeId" variant="outline" :to="`/dispute/${order.disputeId}`"><Scale class="size-4" aria-hidden="true" /> View dispute</BaseButton>
          <BaseButton v-if="order.status !== 'pending' && order.status !== 'cancelled'" variant="ghost" :loading="starting" @click="startConversation({ orderId: order.id })">
            <MessageCircle class="size-4" aria-hidden="true" /> Message {{ isBuyer ? 'seller' : 'buyer' }}
          </BaseButton>
        </template>
      </DashHeader>

      <FormAlert v-if="banner" :tone="banner.tone" :title="banner.title" class="mb-6">
        {{ banner.text }}
        <span v-if="showInspection" class="mt-2 flex items-center gap-2 font-semibold text-fg">
          Inspection window:
          <span class="label-mono rounded-full bg-highlight px-2.5 py-1 text-highlight-fg">{{ inspectionEnded ? 'Ended' : `${inspectionLeft} left` }}</span>
        </span>
      </FormAlert>

      <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-7" aria-labelledby="escrow-title">
        <h2 id="escrow-title" class="mb-6 text-lg font-bold">Escrow status</h2>
        <EscrowTimeline :status="order.status" :timeline="order.timeline" />
      </section>

      <div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div class="space-y-6">
          <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-6" aria-labelledby="item-title">
            <h2 id="item-title" class="text-lg font-bold">Item</h2>
            <RouterLink :to="`/listing/${order.listingId}`" class="mt-4 flex gap-4 rounded-2xl hover:bg-surface">
              <img :src="order.listing.photo" alt="" width="96" height="96" class="size-24 shrink-0 rounded-xl border border-line object-cover" />
              <div class="py-1">
                <p class="font-semibold">{{ order.listing.title }}</p>
                <GradeBadge :grade="order.listing.grade" size="sm" :tooltip="false" class="mt-2" />
              </div>
            </RouterLink>
          </section>

          <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-6" aria-labelledby="delivery-title">
            <h2 id="delivery-title" class="text-lg font-bold">Delivery</h2>
            <dl class="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt class="label-mono text-muted">Method</dt>
                <dd class="mt-1">{{ delivery.label }}</dd>
              </div>
              <div>
                <dt class="label-mono text-muted">Tracking</dt>
                <dd class="mt-1">
                  <template v-if="order.trackingNumber">
                    <span class="font-mono">{{ order.trackingNumber }}</span>
                    <button type="button" class="ml-2 inline-flex align-middle text-muted hover:text-fg" aria-label="Copy tracking number" @click="copyTracking"><Copy class="size-4" /></button>
                    <span class="block text-sm text-muted">{{ order.carrier }}</span>
                  </template>
                  <span v-else class="text-muted">Not shipped yet</span>
                </dd>
              </div>
              <div class="sm:col-span-2">
                <dt class="label-mono text-muted">{{ order.deliveryMethod === 'pickup' ? 'Contact' : 'Address' }}</dt>
                <dd class="mt-1 flex gap-2">
                  <MapPin class="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
                  <span>
                    {{ order.deliveryAddress.fullName }} · {{ order.deliveryAddress.phone }}<br />
                    <template v-if="order.deliveryMethod !== 'pickup'">{{ [order.deliveryAddress.line1, order.deliveryAddress.line2, order.deliveryAddress.city, order.deliveryAddress.state].filter(Boolean).join(', ') }}</template>
                  </span>
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <div class="space-y-6">
          <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-6" aria-labelledby="money-title">
            <h2 id="money-title" class="text-lg font-bold">{{ isBuyer ? 'Payment' : 'Your payout' }}</h2>
            <dl class="mt-4 space-y-2 text-sm">
              <template v-if="isBuyer">
                <div class="flex justify-between"><dt class="text-muted">Item</dt><dd class="font-mono">{{ formatMoney(order.amount) }}</dd></div>
                <div class="flex justify-between"><dt class="text-muted">Buyer protection</dt><dd class="font-mono">{{ formatMoney(order.fees) }}</dd></div>
                <div class="flex justify-between"><dt class="text-muted">Delivery</dt><dd class="font-mono">{{ order.deliveryFee ? formatMoney(order.deliveryFee) : 'Free' }}</dd></div>
                <div class="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total paid</dt><dd>{{ formatMoney(order.total) }}</dd></div>
              </template>
              <template v-else>
                <div class="flex justify-between"><dt class="text-muted">Sale price</dt><dd class="font-mono">{{ formatMoney(order.amount) }}</dd></div>
                <div class="flex justify-between"><dt class="text-muted">Selling fee</dt><dd class="font-mono">−{{ formatMoney(order.sellerFee) }}</dd></div>
                <div class="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>You receive</dt><dd>{{ formatMoney(order.amount - order.sellerFee) }}</dd></div>
              </template>
            </dl>
            <p class="label-mono mt-4 break-all text-[10px] text-muted">Paystack ref · {{ order.paymentReference || '—' }}</p>
          </section>

          <section v-if="other" class="rounded-[var(--radius-card)] border border-line p-5 sm:p-6" aria-labelledby="party-title">
            <h2 id="party-title" class="text-lg font-bold">{{ isBuyer ? 'Seller' : 'Buyer' }}</h2>
            <div class="mt-4 flex items-center gap-3">
              <span class="flex size-11 items-center justify-center rounded-full bg-highlight font-bold text-highlight-fg">{{ initials(other.name) }}</span>
              <div>
                <p class="font-semibold">{{ other.name }}</p>
                <p class="text-sm text-muted">{{ other.location || 'Location not shared' }}</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <BaseModal v-model:open="shipOpen" title="Mark as shipped" description="Add the tracking details so the buyer can follow the parcel.">
        <form id="ship-form" class="space-y-4" novalidate @submit.prevent="shipForm.handleSubmit">
          <FormAlert v-if="shipForm.formError.value">{{ shipForm.formError.value }}</FormAlert>
          <BaseSelect v-model="shipForm.values.carrier" label="Courier" :options="CARRIERS" />
          <BaseInput v-model="shipForm.values.trackingNumber" label="Tracking number" mono autocomplete="off" :error="shipForm.errors.value.trackingNumber" required />
        </form>
        <template #footer="{ close }">
          <BaseButton variant="ghost" @click="close">Cancel</BaseButton>
          <BaseButton type="submit" form="ship-form" :loading="shipForm.submitting.value">Mark as shipped</BaseButton>
        </template>
      </BaseModal>
    </template>
  </div>
</template>
