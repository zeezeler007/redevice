<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { CircleCheck, Truck, PackageSearch, BadgeCheck } from 'lucide-vue-next'
import { orderService } from '@/services/orderService'
import { useRequest } from '@/composables/useRequest'
import { usePageMeta } from '@/composables/usePageMeta'
import { INSPECTION_WINDOW } from '@/config/fees'
import { formatMoney, formatDateTime, orderNumber } from '@/utils/format'
import EscrowTimeline from '@/components/listing/EscrowTimeline.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const route = useRoute()
usePageMeta('Order placed')

const { data: order, loading, error, run } = useRequest((id) => orderService.get(id))
watch(() => route.params.id, (id) => id && run(id), { immediate: true })

const NEXT = [
  { icon: Truck, title: 'The seller ships', text: 'They have 2 business days to send it with tracking. We’ll email you the tracking number.' },
  { icon: PackageSearch, title: 'You inspect it', text: `When it arrives, check it matches the listing. You have ${INSPECTION_WINDOW} from delivery.` },
  { icon: BadgeCheck, title: 'You accept, seller gets paid', text: 'Happy? Accept it in your Orders. Not as described? Open a dispute and the money stays frozen.' },
]
</script>

<template>
  <div class="container-page py-8 lg:py-14">
    <div v-if="loading && !order" class="mx-auto max-w-3xl space-y-5" aria-busy="true">
      <BaseSkeleton class="h-16 w-3/4" />
      <BaseSkeleton class="h-28 w-full" />
      <BaseSkeleton class="h-40 w-full" />
    </div>

    <EmptyState v-else-if="error?.status === 404 || error?.status === 403" title="We couldn’t find that order" message="Check the link, or find it in your Orders." action-label="Go to my orders" action-to="/dashboard/orders" />
    <ErrorState v-else-if="error" :message="error.message" @retry="run(route.params.id)" />

    <div v-else-if="order" class="mx-auto max-w-3xl">
      <span class="flex size-16 items-center justify-center rounded-full bg-success/12 text-success">
        <CircleCheck class="size-9" aria-hidden="true" />
      </span>
      <p class="label-mono mt-6 text-muted">( Payment received )</p>
      <h1 class="display mt-2 text-[clamp(3.25rem,10vw,6.5rem)]">Order placed ✓</h1>
      <p class="mt-3 text-lg text-muted">
        Order <span class="font-mono font-semibold text-fg">{{ orderNumber(order.id) }}</span> · {{ formatDateTime(order.createdAt) }}
      </p>

      <div class="mt-8 flex gap-4 rounded-[var(--radius-card)] border border-line p-4 sm:p-5">
        <img :src="order.listing.photo" alt="" width="96" height="96" class="size-20 shrink-0 rounded-xl border border-line object-cover sm:size-24" />
        <div class="min-w-0 flex-1">
          <p class="font-semibold">{{ order.listing.title }}</p>
          <GradeBadge :grade="order.listing.grade" size="sm" :tooltip="false" class="mt-2" />
          <p class="mt-2 text-sm text-muted">Sold by {{ order.seller?.name }}</p>
        </div>
        <div class="text-right">
          <p class="label-mono text-muted">Total paid</p>
          <p class="text-xl font-bold">{{ formatMoney(order.total) }}</p>
        </div>
      </div>

      <section class="mt-8 rounded-[var(--radius-card)] bg-surface p-5 sm:p-7" aria-labelledby="escrow-status">
        <h2 id="escrow-status" class="text-lg font-bold">Your money is held in escrow</h2>
        <p class="mt-1 text-sm text-muted">The seller can’t touch it until you accept the device.</p>
        <div class="mt-6"><EscrowTimeline :status="order.status" :timeline="order.timeline" /></div>
      </section>

      <section class="mt-10" aria-labelledby="next-title">
        <h2 id="next-title" class="display text-3xl">What happens next</h2>
        <ol class="mt-5 grid gap-4 sm:grid-cols-3">
          <li v-for="(step, i) in NEXT" :key="step.title" class="rounded-[var(--radius-card)] border border-line p-5">
            <span class="flex items-center justify-between">
              <component :is="step.icon" class="size-6 text-brand" aria-hidden="true" />
              <span class="display text-3xl text-muted/40" aria-hidden="true">0{{ i + 1 }}</span>
            </span>
            <h3 class="mt-4 font-semibold">{{ step.title }}</h3>
            <p class="mt-1 text-sm text-muted">{{ step.text }}</p>
          </li>
        </ol>
      </section>

      <div class="mt-10 flex flex-wrap gap-3">
        <BaseButton :to="`/dashboard/orders/${order.id}`" size="lg">View order</BaseButton>
        <BaseButton to="/search" size="lg" variant="outline">Keep shopping</BaseButton>
      </div>
    </div>
  </div>
</template>
