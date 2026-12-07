<script setup>
import { Scale, ChevronRight } from 'lucide-vue-next'
import { disputeService } from '@/services/disputeService'
import { useRequest } from '@/composables/useRequest'
import { DISPUTE_REASONS, labelFor } from '@/config/disputes'
import { formatDate, formatRelative, disputeNumber } from '@/utils/format'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'

const { data, loading, error, run } = useRequest(() => disputeService.list(), { immediate: true })
const lastMessage = (d) => d.messages[d.messages.length - 1]
</script>

<template>
  <div>
    <DashHeader eyebrow="Help" title="Disputes">
      <template #description>
        Problems with an order are handled here. Open a dispute from the order page.
        <RouterLink to="/returns" class="font-semibold text-brand hover:underline">Returns policy</RouterLink>
      </template>
    </DashHeader>

    <ErrorState v-if="error" :message="error.message" @retry="run" />
    <ul v-else-if="loading" class="space-y-3" aria-busy="true">
      <li v-for="i in 2" :key="i"><BaseSkeleton class="h-28 w-full rounded-[var(--radius-card)]!" /></li>
    </ul>
    <EmptyState
      v-else-if="!data?.length"
      :icon="Scale"
      title="No disputes"
      message="If an order arrives damaged, doesn’t match the listing or never turns up, open a dispute from the order page."
      action-label="Go to my orders"
      action-to="/dashboard/orders"
    />
    <ul v-else class="space-y-3">
      <li v-for="d in data" :key="d.id">
        <RouterLink :to="`/dispute/${d.id}`" class="flex items-start gap-4 rounded-[var(--radius-card)] border border-line p-4 transition hover:border-fg/30 hover:bg-surface sm:items-center">
          <img v-if="d.order" :src="d.order.listing.photo" alt="" width="64" height="64" class="size-16 shrink-0 rounded-xl border border-line object-cover" />
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-mono text-sm font-semibold">{{ disputeNumber(d.id) }}</span>
              <StatusPill :status="d.status" />
              <span class="label-mono text-[10px] text-muted">{{ d.role === 'buyer' ? 'You opened' : 'Opened by buyer' }}</span>
            </div>
            <p class="mt-1 truncate font-semibold">{{ labelFor(DISPUTE_REASONS, d.reason) }} · {{ d.order?.listing.title }}</p>
            <p class="mt-1 line-clamp-1 text-sm text-muted">
              <strong class="font-medium text-fg">{{ lastMessage(d).authorName }}:</strong> {{ lastMessage(d).body }}
            </p>
            <p class="label-mono mt-1 text-[10px] text-muted">Opened {{ formatDate(d.createdAt) }} · updated {{ formatRelative(lastMessage(d).at) }}</p>
          </div>
          <ChevronRight class="hidden size-5 shrink-0 text-muted sm:block" aria-hidden="true" />
        </RouterLink>
      </li>
    </ul>
  </div>
</template>
