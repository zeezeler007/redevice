<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { ArrowLeft, Check, Paperclip, Send, ShieldCheck, X, Gavel } from 'lucide-vue-next'
import { uploadService } from '@/services/uploadService'
import { useDisputesStore } from '@/stores/disputes'
import { useToast } from '@/composables/useToast'
import { usePageMeta } from '@/composables/usePageMeta'
import { DISPUTE_REASONS, DISPUTE_OUTCOMES, labelFor } from '@/config/disputes'
import { USE_MOCKS } from '@/config/env'
import { formatMoney, formatDateTime, initials, orderNumber, disputeNumber } from '@/utils/format'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const store = useDisputesStore()
const { current: dispute, loading, error } = storeToRefs(store)
const toast = useToast()

watch(() => route.params.id, (id) => id && route.name === 'dispute' && store.load(String(id)), { immediate: true })
usePageMeta(() => (dispute.value ? `Dispute ${disputeNumber(dispute.value.id)}` : 'Dispute'))

const closed = computed(() => ['resolved', 'closed'].includes(dispute.value?.status))
const STAGES = [
  { key: 'open', label: 'Opened' },
  { key: 'under_review', label: 'Under review' },
  { key: 'resolved', label: 'Resolved' },
]
const stageIndex = computed(() => {
  const order = { open: 0, under_review: 1, resolved: 2, closed: 2 }
  return order[dispute.value?.status] ?? 0
})
const stageDate = (key) => dispute.value?.timeline.find((t) => t.status === key)?.at

const ROLE_STYLE = {
  buyer: 'bg-brand-soft',
  seller: 'bg-surface',
  admin: 'border border-highlight bg-highlight/15',
}
const isMine = (m) => m.role === dispute.value?.role

// ---- Reply with optional photo attachments
const body = ref('')
const files = ref([]) // [{ id, url, file }]
const sending = ref(false)
const replyError = ref('')
const fileInput = ref(null)
const thread = ref(null)

function addFiles(e) {
  const picked = [...e.target.files].filter((f) => f.type.startsWith('image/')).slice(0, 4 - files.value.length)
  files.value = [...files.value, ...picked.map((file) => ({ id: `${file.name}-${file.size}`, url: URL.createObjectURL(file), file }))]
  e.target.value = ''
}
function removeFile(id) {
  const f = files.value.find((x) => x.id === id)
  if (f) URL.revokeObjectURL(f.url)
  files.value = files.value.filter((x) => x.id !== id)
}

async function send() {
  replyError.value = ''
  if (!body.value.trim() && !files.value.length) {
    replyError.value = 'Write a message or attach a photo.'
    return
  }
  sending.value = true
  try {
    const attachments = await Promise.all(files.value.map((f) => uploadService.upload(f.file).then((r) => r.url)))
    await store.reply({ body: body.value.trim(), attachments })
    files.value.forEach((f) => URL.revokeObjectURL(f.url))
    body.value = ''
    files.value = []
    await nextTick()
    thread.value?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  } catch (err) {
    replyError.value = err.fieldErrors?.body || err.message
  } finally {
    sending.value = false
  }
}

const resolving = ref(false)
async function simulate() {
  resolving.value = true
  try {
    await store.simulateResolution()
    toast.success('Dispute resolved', 'Simulated admin decision applied.')
  } catch (err) {
    toast.error('Couldn’t resolve', err.message)
  } finally {
    resolving.value = false
  }
}

const RESOLUTION_LABELS = { refund: 'Full refund to the buyer', partial_refund: 'Partial refund', release: 'Payment released to the seller' }
</script>

<template>
  <div>
    <RouterLink to="/dashboard/disputes" class="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-fg">
      <ArrowLeft class="size-4" aria-hidden="true" /> All disputes
    </RouterLink>

    <div v-if="loading && !dispute" class="space-y-5" aria-busy="true">
      <BaseSkeleton class="h-16 w-1/2" /><BaseSkeleton class="h-24 w-full" /><BaseSkeleton class="h-80 w-full" />
    </div>
    <EmptyState v-else-if="error?.status === 404 || error?.status === 403" title="Dispute not found" message="It doesn’t exist, or you’re not part of it." action-label="All disputes" action-to="/dashboard/disputes" />
    <ErrorState v-else-if="error" :message="error.message" @retry="store.load(route.params.id)" />

    <template v-else-if="dispute">
      <DashHeader eyebrow="Dispute" :title="disputeNumber(dispute.id)">
        <template #description>
          <span class="flex flex-wrap items-center gap-2">
            <StatusPill :status="dispute.status" />
            <span class="text-sm">{{ labelFor(DISPUTE_REASONS, dispute.reason) }}</span>
          </span>
        </template>
        <template #actions>
          <BaseButton v-if="USE_MOCKS && !closed" variant="outline" size="sm" :loading="resolving" @click="simulate">
            <Gavel class="size-4" aria-hidden="true" /> Dev · Simulate admin resolution
          </BaseButton>
        </template>
      </DashHeader>

      <!-- Status timeline -->
      <ol class="mb-8 grid grid-cols-3 gap-2" aria-label="Dispute progress">
        <li v-for="(s, i) in STAGES" :key="s.key" :aria-current="i === stageIndex ? 'step' : undefined">
          <span :class="['block h-1.5 rounded-full', i <= stageIndex ? (i === 2 ? 'bg-success' : 'bg-brand') : 'bg-line']" aria-hidden="true" />
          <span :class="['mt-2 flex items-center gap-1 text-sm font-semibold', i > stageIndex && 'text-muted']">
            <Check v-if="i < stageIndex || (i === 2 && stageIndex === 2)" class="size-4" aria-hidden="true" />{{ s.label }}
          </span>
          <span v-if="stageDate(s.key)" class="label-mono text-[10px] text-muted">{{ formatDateTime(stageDate(s.key)) }}</span>
        </li>
      </ol>

      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <!-- Thread -->
        <section class="min-w-0" aria-labelledby="thread-title">
          <h2 id="thread-title" class="text-lg font-bold">Messages</h2>

          <div v-if="dispute.resolution" class="mt-4 rounded-[var(--radius-card)] border border-success/40 bg-success/8 p-5" role="status">
            <p class="flex items-center gap-2 font-bold"><ShieldCheck class="size-5 text-success" aria-hidden="true" /> {{ RESOLUTION_LABELS[dispute.resolution.outcome] }}</p>
            <p v-if="dispute.resolution.amount" class="mt-1 text-2xl font-bold">{{ formatMoney(dispute.resolution.amount) }} refunded</p>
            <p class="mt-2 text-sm text-muted">{{ dispute.resolution.note }}</p>
            <p class="label-mono mt-2 text-[10px] text-muted">{{ formatDateTime(dispute.resolution.at) }}</p>
          </div>

          <ol ref="thread" class="mt-4 space-y-4" aria-live="polite">
            <li v-for="m in dispute.messages" :key="m.id" :class="['flex gap-3', isMine(m) && 'flex-row-reverse']">
              <span
                :class="['flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold', m.role === 'admin' ? 'bg-highlight text-highlight-fg' : 'bg-inverse text-inverse-fg']"
                aria-hidden="true"
              >
                {{ m.role === 'admin' ? 'RD' : initials(m.authorName) }}
              </span>
              <div :class="['max-w-[85%] rounded-2xl p-4', ROLE_STYLE[m.role]]">
                <p class="flex flex-wrap items-center gap-x-2 text-sm">
                  <strong>{{ isMine(m) ? 'You' : m.authorName }}</strong>
                  <span class="label-mono text-[10px] text-muted">{{ m.role }}</span>
                  <span class="label-mono text-[10px] text-muted">{{ formatDateTime(m.at) }}</span>
                </p>
                <p v-if="m.body" class="mt-1.5 whitespace-pre-line text-[15px]">{{ m.body }}</p>
                <ul v-if="m.attachments?.length" class="mt-3 flex flex-wrap gap-2">
                  <li v-for="(a, i) in m.attachments" :key="i">
                    <a :href="a" target="_blank" rel="noopener" :aria-label="`Open attachment ${i + 1}`">
                      <img :src="a" alt="" width="80" height="80" class="size-20 rounded-xl border border-line object-cover" />
                    </a>
                  </li>
                </ul>
              </div>
            </li>
          </ol>

          <form v-if="!closed" class="mt-6 rounded-[var(--radius-card)] border border-line p-3" novalidate @submit.prevent="send">
            <label for="reply" class="sr-only">Reply</label>
            <textarea
              id="reply"
              v-model="body"
              rows="3"
              maxlength="2000"
              placeholder="Write a reply…"
              :aria-invalid="replyError ? 'true' : undefined"
              :aria-describedby="replyError ? 'reply-error' : undefined"
              class="w-full resize-y rounded-xl bg-transparent px-2 py-1.5 focus:outline-none"
              @keydown.ctrl.enter="send"
              @keydown.meta.enter="send"
            />
            <ul v-if="files.length" class="flex flex-wrap gap-2 px-2 pb-2">
              <li v-for="f in files" :key="f.id" class="relative">
                <img :src="f.url" alt="" class="size-16 rounded-lg object-cover" />
                <button type="button" class="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-inverse text-inverse-fg" aria-label="Remove attachment" @click="removeFile(f.id)">
                  <X class="size-3.5" aria-hidden="true" />
                </button>
              </li>
            </ul>
            <p v-if="replyError" id="reply-error" class="px-2 pb-2 text-sm text-danger" role="alert">{{ replyError }}</p>
            <div class="flex items-center justify-between gap-2 border-t border-line pt-2">
              <button type="button" class="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted hover:bg-surface hover:text-fg" :disabled="files.length >= 4" @click="fileInput?.click()">
                <Paperclip class="size-4" aria-hidden="true" /> Attach photo
              </button>
              <input ref="fileInput" type="file" accept="image/*" multiple class="sr-only" tabindex="-1" aria-hidden="true" @change="addFiles" />
              <BaseButton type="submit" size="sm" :loading="sending"><Send class="size-4" aria-hidden="true" /> Send</BaseButton>
            </div>
          </form>
          <p v-else class="mt-6 rounded-2xl bg-surface p-4 text-sm text-muted">This dispute is closed. Contact <RouterLink to="/support" class="font-semibold text-brand hover:underline">Support</RouterLink> if you need more help.</p>
        </section>

        <!-- Details -->
        <aside class="space-y-4">
          <RouterLink v-if="dispute.order" :to="`/dashboard/orders/${dispute.order.id}`" class="flex gap-3 rounded-[var(--radius-card)] border border-line p-4 hover:bg-surface">
            <img :src="dispute.order.listing.photo" alt="" width="56" height="56" class="size-14 shrink-0 rounded-xl border border-line object-cover" />
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold">{{ dispute.order.listing.title }}</p>
              <p class="label-mono text-[10px] text-muted">{{ orderNumber(dispute.order.id) }} · {{ formatMoney(dispute.order.total) }}</p>
              <StatusPill :status="dispute.order.status" class="mt-1.5" />
            </div>
          </RouterLink>
          <dl class="space-y-3 rounded-[var(--radius-card)] border border-line p-4 text-sm">
            <div><dt class="label-mono text-muted">Reason</dt><dd class="mt-0.5 font-medium">{{ labelFor(DISPUTE_REASONS, dispute.reason) }}</dd></div>
            <div><dt class="label-mono text-muted">Buyer wants</dt><dd class="mt-0.5 font-medium">{{ labelFor(DISPUTE_OUTCOMES, dispute.desiredOutcome) }}</dd></div>
            <div><dt class="label-mono text-muted">Opened</dt><dd class="mt-0.5">{{ formatDateTime(dispute.createdAt) }}</dd></div>
            <div v-if="dispute.evidence.length">
              <dt class="label-mono text-muted">Evidence</dt>
              <dd class="mt-2 flex flex-wrap gap-2">
                <a v-for="(e, i) in dispute.evidence" :key="i" :href="e" target="_blank" rel="noopener" :aria-label="`Open evidence photo ${i + 1}`">
                  <img :src="e" alt="" width="64" height="64" class="size-16 rounded-lg border border-line object-cover" />
                </a>
              </dd>
            </div>
          </dl>
          <RouterLink
            v-if="dispute.conversationId"
            :to="`/dashboard/messages/${dispute.conversationId}`"
            class="block rounded-[var(--radius-card)] border border-line p-4 text-sm font-semibold hover:bg-surface"
          >
            Order chat →
            <span class="block font-normal text-muted">Earlier messages between buyer and seller. Our team can see them too.</span>
          </RouterLink>
          <FormAlert tone="info">
            Our team reviews unresolved disputes within 48 hours. See the <RouterLink to="/returns" class="font-semibold text-brand hover:underline">Returns policy</RouterLink>.
          </FormAlert>
        </aside>
      </div>
    </template>
  </div>
</template>
