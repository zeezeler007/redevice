<script setup>
import { computed, ref } from 'vue'
import { Plus, Package, Wallet, Truck, PackageCheck, PackageOpen, FilePen, ChevronRight, MessageCircle } from 'lucide-vue-next'
import { accountService } from '@/services/accountService'
import { useAuthStore } from '@/stores/auth'
import { useRequest } from '@/composables/useRequest'
import { useToast } from '@/composables/useToast'
import { formatMoney, formatDate, formatRelative, orderNumber } from '@/utils/format'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatCard from '@/components/dashboard/StatCard.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const auth = useAuthStore()
const toast = useToast()
const { data, loading, error, run } = useRequest(() => accountService.dashboard(), { immediate: true })

const greeting = computed(() => {
  const h = new Date().getHours()
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
  return `${part}, ${auth.user?.name?.split(' ')[0] || 'there'}`
})

const stats = computed(() => {
  const s = data.value?.stats
  if (!s) return []
  return [
    { label: 'Active listings', value: s.activeListings, to: '/dashboard/listings' },
    { label: 'Pending orders', value: s.pendingOrders, to: '/dashboard/orders' },
    { label: 'In escrow', value: formatMoney(s.inEscrow), to: '/dashboard/transactions' },
    { label: 'Available for payout', value: formatMoney(s.availableForPayout), to: '/dashboard/transactions', highlight: s.availableForPayout > 0 },
    { label: 'Open disputes', value: s.openDisputes, to: '/dashboard/disputes' },
  ]
})

const ACTION_ICONS = { ship: Truck, accept: PackageCheck, confirm: PackageOpen, draft: FilePen, message: MessageCircle }
const actionLink = (a) =>
  a.conversationId ? `/dashboard/messages/${a.conversationId}` : a.listingId ? `/dashboard/listings/${a.listingId}/edit` : `/dashboard/orders/${a.orderId}`

const resending = ref(false)
async function resend() {
  resending.value = true
  try {
    await auth.resendVerification()
    toast.success('Verification email sent', `Check ${auth.user.email}.`)
  } catch (err) {
    toast.error('Couldn’t send the email', err.message)
  } finally {
    resending.value = false
  }
}
</script>

<template>
  <div>
    <DashHeader eyebrow="Dashboard" :title="greeting">
      <template #actions>
        <BaseButton to="/dashboard/listings/new"><Plus class="size-4" aria-hidden="true" /> Create listing</BaseButton>
      </template>
    </DashHeader>

    <FormAlert v-if="auth.user && !auth.user.emailVerified" tone="info" title="Verify your email" class="mb-6">
      We sent a link to <strong>{{ auth.user.email }}</strong>. Verify it to get order updates and payouts.
      <span class="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        <button type="button" class="font-semibold text-brand hover:underline disabled:opacity-50" :disabled="resending" @click="resend">
          {{ resending ? 'Sending…' : 'Resend email' }}
        </button>
        <RouterLink :to="{ path: '/verify-email', query: { email: auth.user.email } }" class="font-semibold text-brand hover:underline">I have a link</RouterLink>
      </span>
    </FormAlert>

    <ErrorState v-if="error" :message="error.message" @retry="run" />

    <template v-else>
      <section aria-label="Summary">
        <ul class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          <template v-if="loading && !data">
            <li v-for="i in 5" :key="i"><BaseSkeleton class="h-28 w-full rounded-[var(--radius-card)]!" /></li>
          </template>
          <li v-for="s in stats" v-else :key="s.label" :class="s.label === 'Open disputes' && 'col-span-2 md:col-span-1'">
            <StatCard v-bind="s" class="h-full" />
          </li>
        </ul>
      </section>

      <section class="mt-6 flex flex-wrap gap-2" aria-label="Quick actions">
        <BaseButton to="/dashboard/listings/new" variant="outline" size="sm"><Plus class="size-4" aria-hidden="true" /> Create listing</BaseButton>
        <BaseButton to="/dashboard/orders" variant="outline" size="sm"><Package class="size-4" aria-hidden="true" /> View orders</BaseButton>
        <BaseButton :to="{ path: '/dashboard/transactions', query: { payout: '1' } }" variant="outline" size="sm"><Wallet class="size-4" aria-hidden="true" /> Withdraw</BaseButton>
      </section>

      <div class="mt-10 grid gap-8 xl:grid-cols-2">
        <section class="xl:col-span-2" aria-labelledby="todo-title">
          <h2 id="todo-title" class="text-xl font-bold">Needs your attention</h2>
          <div v-if="loading && !data" class="mt-4 space-y-2"><BaseSkeleton v-for="i in 2" :key="i" class="h-16 w-full" /></div>
          <ul v-else-if="data?.needsAction.length" class="mt-4 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line">
            <li v-for="a in data.needsAction" :key="`${a.type}-${a.orderId || a.listingId || a.conversationId}`">
              <RouterLink :to="actionLink(a)" class="flex items-center gap-4 p-4 hover:bg-surface">
                <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-highlight text-highlight-fg">
                  <component :is="ACTION_ICONS[a.type]" class="size-5" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block font-semibold">{{ a.label }}</span>
                  <span class="block truncate text-sm text-muted">{{ a.title }}<template v-if="a.orderId"> · <span class="font-mono">{{ orderNumber(a.orderId) }}</span></template></span>
                </span>
                <ChevronRight class="size-5 shrink-0 text-muted" aria-hidden="true" />
              </RouterLink>
            </li>
          </ul>
          <p v-else class="mt-4 rounded-[var(--radius-card)] border border-dashed border-line p-5 text-sm text-muted">You’re all caught up. Nothing needs your attention right now.</p>
        </section>

        <section aria-labelledby="recent-orders-title">
          <div class="flex items-center justify-between">
            <h2 id="recent-orders-title" class="text-xl font-bold">Latest orders</h2>
            <RouterLink to="/dashboard/orders" class="text-sm font-semibold text-brand hover:underline">All orders</RouterLink>
          </div>
          <div v-if="loading && !data" class="mt-4 space-y-2"><BaseSkeleton v-for="i in 3" :key="i" class="h-16 w-full" /></div>
          <ul v-else-if="data?.recentOrders.length" class="mt-4 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line">
            <li v-for="o in data.recentOrders" :key="o.id">
              <RouterLink :to="`/dashboard/orders/${o.id}`" class="flex items-center gap-3 p-3.5 hover:bg-surface">
                <img :src="o.listing.photo" alt="" width="48" height="48" class="size-12 shrink-0 rounded-xl border border-line object-cover" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-semibold">{{ o.listing.title }}</span>
                  <span class="label-mono block text-[10px] text-muted">{{ o.role === 'buyer' ? 'Bought' : 'Sold' }} · {{ orderNumber(o.id) }} · {{ formatDate(o.createdAt) }}</span>
                </span>
                <StatusPill :status="o.status" class="hidden sm:inline-flex" />
              </RouterLink>
            </li>
          </ul>
          <EmptyState v-else compact :icon="Package" title="No orders yet" message="Orders you buy or sell show up here." action-label="Browse devices" action-to="/search" />
        </section>

        <section aria-labelledby="recent-tx-title">
          <div class="flex items-center justify-between">
            <h2 id="recent-tx-title" class="text-xl font-bold">Latest transactions</h2>
            <RouterLink to="/dashboard/transactions" class="text-sm font-semibold text-brand hover:underline">All transactions</RouterLink>
          </div>
          <div v-if="loading && !data" class="mt-4 space-y-2"><BaseSkeleton v-for="i in 3" :key="i" class="h-14 w-full" /></div>
          <ul v-else-if="data?.recentTransactions.length" class="mt-4 divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line">
            <li v-for="t in data.recentTransactions" :key="t.id" class="flex items-center gap-3 p-3.5">
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">{{ t.description }}</span>
                <span class="label-mono block text-[10px] text-muted">{{ t.reference }} · {{ formatRelative(t.createdAt) }}</span>
              </span>
              <span :class="['font-mono text-sm font-semibold', t.direction === 'in' ? 'text-success' : 'text-danger-strong']">
                {{ t.direction === 'in' ? '+' : '−' }}{{ formatMoney(t.amount) }}
              </span>
            </li>
          </ul>
          <EmptyState v-else compact :icon="Wallet" title="No transactions yet" message="Sales, purchases and payouts appear here." />
        </section>
      </div>
    </template>
  </div>
</template>
