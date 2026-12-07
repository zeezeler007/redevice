<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Scale } from 'lucide-vue-next'
import { orderService } from '@/services/orderService'
import { disputeService } from '@/services/disputeService'
import { uploadService } from '@/services/uploadService'
import { useRequest } from '@/composables/useRequest'
import { useForm } from '@/composables/useForm'
import { useToast } from '@/composables/useToast'
import { DISPUTE_REASONS, DISPUTE_OUTCOMES } from '@/config/disputes'
import { formatMoney, formatDate, orderNumber } from '@/utils/format'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import PhotoUploader from '@/components/ui/PhotoUploader.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const orderId = computed(() => String(route.query.orderId || ''))
const { data: order, loading, error, run } = useRequest((id) => orderService.get(id))
watch(orderId, (id) => id && run(id), { immediate: true })

const blocked = computed(() => {
  const o = order.value
  if (!o) return null
  if (o.role !== 'buyer') return 'Only the buyer can open a dispute. If you’re the seller, reply in the dispute thread once the buyer opens one.'
  if (o.disputeId) return 'There’s already a dispute open for this order.'
  if (!['paid', 'shipped', 'delivered'].includes(o.status)) return 'This order can no longer be disputed.'
  return null
})

const evidence = ref([])

const { values, errors, formError, submitting, handleSubmit } = useForm(
  { reason: '', description: '', desiredOutcome: '' },
  {
    validate: (v) => ({
      reason: v.reason ? '' : 'Choose what went wrong.',
      description: v.description.trim().length < 20 ? 'Describe the problem in at least 20 characters.' : '',
      desiredOutcome: v.desiredOutcome ? '' : 'Choose the outcome you’d like.',
    }),
    submit: async (v) => {
      const urls = await Promise.all(evidence.value.map((p) => (p.file ? uploadService.upload(p.file).then((r) => r.url) : p.url)))
      const dispute = await disputeService.open({ orderId: orderId.value, reason: v.reason, description: v.description.trim(), desiredOutcome: v.desiredOutcome, evidence: urls })
      toast.success('Dispute opened', 'The payment is frozen and the seller has been notified.')
      router.replace(`/dispute/${dispute.id}`)
    },
  },
)
</script>

<template>
  <div class="max-w-3xl">
    <RouterLink :to="orderId ? `/dashboard/orders/${orderId}` : '/dashboard/orders'" class="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
      <ArrowLeft class="size-4" aria-hidden="true" /> Back to order
    </RouterLink>
    <DashHeader eyebrow="Disputes" title="Open a dispute">
      <template #description>
        Tell us what’s wrong. The payment stays frozen until it’s resolved. Read the
        <RouterLink to="/returns" class="font-semibold text-brand hover:underline">Returns policy</RouterLink> for what’s covered.
      </template>
    </DashHeader>

    <EmptyState v-if="!orderId" :icon="Scale" title="Choose an order first" message="Open a dispute from the order that has a problem." action-label="Go to my orders" action-to="/dashboard/orders" />
    <div v-else-if="loading" class="space-y-4" aria-busy="true"><BaseSkeleton class="h-28 w-full" /><BaseSkeleton class="h-72 w-full" /></div>
    <EmptyState v-else-if="error?.status === 404 || error?.status === 403" title="Order not found" message="It doesn’t exist, or it isn’t one of yours." action-label="Go to my orders" action-to="/dashboard/orders" />
    <ErrorState v-else-if="error" :message="error.message" @retry="run(orderId)" />

    <template v-else-if="order">
      <section class="flex gap-4 rounded-[var(--radius-card)] border border-line p-4" aria-label="Order">
        <img :src="order.listing.photo" alt="" width="80" height="80" class="size-20 shrink-0 rounded-xl border border-line object-cover" />
        <div class="min-w-0 flex-1">
          <p class="font-semibold">{{ order.listing.title }}</p>
          <p class="label-mono mt-1 text-[10px] text-muted">{{ orderNumber(order.id) }} · {{ formatDate(order.createdAt) }} · from {{ order.seller?.name }}</p>
          <StatusPill :status="order.status" class="mt-2" />
        </div>
        <p class="font-bold">{{ formatMoney(order.total) }}</p>
      </section>

      <FormAlert v-if="blocked" tone="info" class="mt-6">
        {{ blocked }}
        <RouterLink v-if="order.disputeId" :to="`/dispute/${order.disputeId}`" class="ml-1 font-semibold text-brand hover:underline">View dispute</RouterLink>
      </FormAlert>

      <form v-else class="mt-8 space-y-8" novalidate @submit.prevent="handleSubmit">
        <FormAlert v-if="formError">{{ formError }}</FormAlert>

        <fieldset>
          <legend class="text-sm font-medium">What went wrong? <span class="text-danger" aria-hidden="true">*</span></legend>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <label v-for="r in DISPUTE_REASONS" :key="r.value" class="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
              <input v-model="values.reason" type="radio" name="reason" :value="r.value" class="size-4 accent-[var(--rd-brand)]" :aria-invalid="errors.reason ? 'true' : undefined" />
              <span class="font-medium">{{ r.label }}</span>
            </label>
          </div>
          <p v-if="errors.reason" class="mt-2 text-sm text-danger" role="alert">{{ errors.reason }}</p>
        </fieldset>

        <BaseTextarea
          v-model="values.description"
          label="Describe the problem"
          :rows="5"
          :maxlength="2000"
          placeholder="What’s different from the listing? When did you notice? Include anything that helps us understand."
          :error="errors.description"
          required
        />

        <PhotoUploader v-model="evidence" label="Evidence photos (optional)" :max="6" helper="Photos of the damage, the parcel or the screen showing the problem." />

        <fieldset>
          <legend class="text-sm font-medium">What outcome would you like? <span class="text-danger" aria-hidden="true">*</span></legend>
          <div class="mt-3 grid gap-2 sm:grid-cols-3">
            <label v-for="o in DISPUTE_OUTCOMES" :key="o.value" class="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
              <input v-model="values.desiredOutcome" type="radio" name="outcome" :value="o.value" class="size-4 accent-[var(--rd-brand)]" :aria-invalid="errors.desiredOutcome ? 'true' : undefined" />
              <span class="text-sm font-medium">{{ o.label }}</span>
            </label>
          </div>
          <p v-if="errors.desiredOutcome" class="mt-2 text-sm text-danger" role="alert">{{ errors.desiredOutcome }}</p>
        </fieldset>

        <div class="flex flex-wrap gap-3 border-t border-line pt-6">
          <BaseButton type="submit" size="lg" :loading="submitting">Open dispute</BaseButton>
          <BaseButton :to="`/dashboard/orders/${order.id}`" variant="ghost" size="lg">Cancel</BaseButton>
        </div>
      </form>
    </template>
  </div>
</template>
