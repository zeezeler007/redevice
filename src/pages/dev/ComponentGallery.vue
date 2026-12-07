<script setup>
// Development-only gallery for reviewing the UI kit in light and dark mode.
import { computed, ref } from 'vue'
import { Plus, Smartphone } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { GRADE_ORDER } from '@/config/grades'
import { formatMoney, formatDate } from '@/utils/format'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import BaseCheckbox from '@/components/ui/BaseCheckbox.vue'
import PasswordField from '@/components/ui/PasswordField.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import DataTable from '@/components/ui/DataTable.vue'
import Pagination from '@/components/ui/Pagination.vue'
import Stepper from '@/components/ui/Stepper.vue'
import PhotoUploader from '@/components/ui/PhotoUploader.vue'
import TrustStrip from '@/components/listing/TrustStrip.vue'

const auth = useAuthStore()
const toast = useToast()
const confirm = useConfirm()

const signingIn = ref(false)
async function toggleDemoSession() {
  if (auth.isAuthenticated) return auth.logout()
  signingIn.value = true
  try {
    await auth.login({ email: 'buyer@demo.com', password: 'demo1234' })
  } finally {
    signingIn.value = false
  }
}

const form = ref({ name: '', email: 'not-an-email', imei: '', password: '', brand: '', notes: '', terms: false, faults: [] })
const loading = ref(false)
function fakeSubmit() {
  loading.value = true
  setTimeout(() => {
    loading.value = false
    toast.success('Saved', 'The form “submitted” after 800ms.')
  }, 800)
}

const modalOpen = ref(false)
const sheetOpen = ref(false)
async function askConfirm() {
  const ok = await confirm({ title: 'Delete listing?', message: 'This can’t be undone.', confirmText: 'Delete', danger: true })
  toast.info(ok ? 'Confirmed' : 'Cancelled')
}

const statuses = ['pending', 'paid', 'shipped', 'delivered', 'accepted', 'completed', 'disputed', 'refunded', 'draft', 'active', 'paused', 'sold', 'ended', 'failed', 'open', 'under_review', 'resolved', 'clean', 'blacklisted', 'live']

const step = ref(1)
const steps = ['Device', 'Condition', 'Photos', 'Pricing', 'Review']

const photos = ref([])

const page = ref(1)
const allRows = Array.from({ length: 23 }, (_, i) => ({
  id: `t${i}`,
  date: new Date(Date.now() - i * 86400000 * 2).toISOString(),
  type: ['sale', 'purchase', 'payout', 'fee'][i % 4],
  reference: `RD-TX-${(48210 + i * 37).toString(36).toUpperCase()}`,
  amount: 25000 + i * 13500,
  direction: i % 3 ? 'in' : 'out',
  status: ['completed', 'pending', 'failed'][i % 3],
}))
const rows = computed(() => allRows.slice((page.value - 1) * 5, page.value * 5))
const columns = [
  { key: 'date', label: 'Date' },
  { key: 'type', label: 'Type' },
  { key: 'reference', label: 'Reference', mono: true },
  { key: 'amount', label: 'Amount', align: 'right' },
  { key: 'status', label: 'Status', align: 'right' },
]
const tableLoading = ref(false)
function reloadTable() {
  tableLoading.value = true
  setTimeout(() => (tableLoading.value = false), 900)
}
</script>

<template>
  <div class="container-page space-y-16 py-12">
    <header class="space-y-4">
      <p class="label-mono text-muted">( Development only )</p>
      <h1 class="display text-6xl sm:text-8xl">Component gallery</h1>
      <div class="flex flex-wrap gap-3">
        <BaseButton variant="inverse" :loading="signingIn" @click="toggleDemoSession">
          {{ auth.isAuthenticated ? 'Sign out' : 'Sign in as demo buyer' }}
        </BaseButton>
      </div>
    </header>

    <section class="space-y-5">
      <h2 class="display text-4xl">Type & tokens</h2>
      <p class="display text-6xl">Any condition. Honestly graded.</p>
      <p class="max-w-2xl">Inter body text at 16px. <a href="#" class="font-semibold text-brand hover:underline">A link</a> in brand blue.</p>
      <p class="label-mono">IMEI checked ✓ · Unlocked · Battery 89% · {{ formatMoney(485000) }} · {{ formatDate(new Date()) }}</p>
      <div class="flex flex-wrap gap-3">
        <span v-for="t in ['bg', 'surface', 'surface-2', 'line', 'fg', 'muted', 'brand', 'highlight', 'success', 'warning', 'danger']" :key="t" class="flex flex-col items-center gap-1.5">
          <span class="size-14 rounded-2xl border border-line" :style="{ background: `var(--rd-${t})` }" />
          <span class="label-mono text-[10px] text-muted">{{ t }}</span>
        </span>
      </div>
    </section>

    <section class="space-y-5">
      <h2 class="display text-4xl">Buttons</h2>
      <div class="flex flex-wrap items-center gap-3">
        <BaseButton>Primary</BaseButton>
        <BaseButton variant="inverse">Inverse</BaseButton>
        <BaseButton variant="outline">Outline</BaseButton>
        <BaseButton variant="ghost">Ghost</BaseButton>
        <BaseButton variant="highlight">Highlight</BaseButton>
        <BaseButton variant="danger">Danger</BaseButton>
        <BaseButton loading>Loading</BaseButton>
        <BaseButton disabled>Disabled</BaseButton>
        <BaseButton size="sm"><Plus class="size-4" /> Small</BaseButton>
        <BaseButton size="lg">Large</BaseButton>
        <BaseButton icon-only variant="outline" aria-label="Add"><Plus class="size-5" /></BaseButton>
      </div>
    </section>

    <section class="space-y-5">
      <h2 class="display text-4xl">Badges & pills</h2>
      <div class="flex flex-wrap gap-2">
        <GradeBadge v-for="g in GRADE_ORDER" :key="g" :grade="g" />
      </div>
      <div class="flex flex-wrap gap-2">
        <GradeBadge v-for="g in GRADE_ORDER" :key="g" :grade="g" size="lg" show-name />
      </div>
      <div class="flex flex-wrap gap-2">
        <StatusPill v-for="s in statuses" :key="s" :status="s" />
      </div>
    </section>

    <section class="grid gap-10 lg:grid-cols-2">
      <div class="space-y-5">
        <h2 class="display text-4xl">Form kit</h2>
        <form class="space-y-5" @submit.prevent="fakeSubmit">
          <BaseInput v-model="form.name" label="Full name" helper="As it appears on your bank account." required autocomplete="name" />
          <BaseInput v-model="form.email" label="Email" type="email" error="Enter a valid email address." />
          <BaseInput v-model="form.imei" label="IMEI" mono inputmode="numeric" maxlength="15" placeholder="15 digits">
            <template #prefix><Smartphone class="size-4" /></template>
          </BaseInput>
          <PasswordField v-model="form.password" show-strength autocomplete="new-password" />
          <BaseSelect v-model="form.brand" label="Brand" placeholder="Choose a brand" :options="['Apple', 'Samsung', 'Google']" />
          <BaseTextarea v-model="form.notes" label="Description" :maxlength="500" helper="Mention any faults honestly." />
          <div class="space-y-2">
            <BaseCheckbox v-model="form.faults" value="screen" label="Cracked screen" />
            <BaseCheckbox v-model="form.faults" value="battery" label="Battery needs replacing" description="Health below 80%" />
          </div>
          <BaseCheckbox v-model="form.terms" error="You need to accept the terms.">
            I agree to the <a href="#" class="font-semibold text-brand">Terms</a> and <a href="#" class="font-semibold text-brand">Privacy policy</a>
          </BaseCheckbox>
          <BaseButton type="submit" :loading="loading" block>Submit</BaseButton>
        </form>
      </div>
      <div class="space-y-5">
        <h2 class="display text-4xl">Stepper & photos</h2>
        <Stepper :steps="steps" :current="step" @select="step = $event" />
        <div class="flex gap-2">
          <BaseButton size="sm" variant="outline" :disabled="step === 0" @click="step--">Back</BaseButton>
          <BaseButton size="sm" :disabled="step === steps.length - 1" @click="step++">Next</BaseButton>
        </div>
        <PhotoUploader v-model="photos" />
      </div>
    </section>

    <section class="space-y-5">
      <h2 class="display text-4xl">Overlays & feedback</h2>
      <div class="flex flex-wrap gap-3">
        <BaseButton variant="outline" @click="modalOpen = true">Open modal</BaseButton>
        <BaseButton variant="outline" @click="sheetOpen = true">Open bottom sheet</BaseButton>
        <BaseButton variant="outline" @click="askConfirm">Confirm dialog</BaseButton>
        <BaseButton variant="outline" @click="toast.success('Listing published', 'It’s now live.', { action: { label: 'View listing', to: '/' } })">Success toast</BaseButton>
        <BaseButton variant="outline" @click="toast.error('Payment failed', 'Your card was declined.')">Error toast</BaseButton>
      </div>
      <div class="grid gap-4 md:grid-cols-3">
        <div class="card">
          <EmptyState title="No listings yet" message="Create your first listing to start selling." action-label="Create listing" action-to="/dashboard/listings/new" compact />
        </div>
        <div class="card">
          <ErrorState compact @retry="toast.info('Retrying…')" />
        </div>
        <div class="card space-y-4 p-5">
          <BaseSkeleton class="aspect-square w-full" />
          <BaseSkeleton variant="line" :lines="3" />
        </div>
      </div>
    </section>

    <section class="space-y-5">
      <div class="flex items-center justify-between">
        <h2 class="display text-4xl">Data table</h2>
        <BaseButton size="sm" variant="outline" @click="reloadTable">Show loading</BaseButton>
      </div>
      <DataTable :columns="columns" :rows="rows" :loading="tableLoading" caption="Transactions">
        <template #cell-date="{ value }">{{ formatDate(value) }}</template>
        <template #cell-type="{ value }"><span class="capitalize">{{ value }}</span></template>
        <template #cell-amount="{ row }">
          <span :class="['font-semibold', row.direction === 'in' ? 'text-success' : 'text-danger']">
            {{ row.direction === 'in' ? '+' : '−' }}{{ formatMoney(row.amount) }}
          </span>
        </template>
        <template #cell-status="{ value }"><StatusPill :status="value" /></template>
      </DataTable>
      <Pagination v-model="page" :total="allRows.length" :page-size="5" />
    </section>

    <section class="space-y-5">
      <h2 class="display text-4xl">Trust strip</h2>
      <TrustStrip />
    </section>

    <BaseModal v-model:open="modalOpen" title="Request payout" description="Funds arrive in 1–2 business days.">
      <BaseInput label="Amount" type="number" />
      <template #footer="{ close }">
        <BaseButton variant="ghost" @click="close">Cancel</BaseButton>
        <BaseButton @click="close">Request payout</BaseButton>
      </template>
    </BaseModal>

    <BaseModal v-model:open="sheetOpen" variant="sheet" title="Filters">
      <div class="space-y-4">
        <BaseCheckbox label="Unlocked only" />
        <BaseCheckbox label="IMEI clean" />
      </div>
      <template #footer="{ close }">
        <BaseButton variant="ghost" @click="close">Clear</BaseButton>
        <BaseButton @click="close">Apply</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>
