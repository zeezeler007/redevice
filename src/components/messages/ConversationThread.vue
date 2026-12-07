<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ArrowLeft, Ban, Flag, Paperclip, Send, ShieldAlert, ShieldCheck, X, EyeOff } from 'lucide-vue-next'
import { messageService } from '@/services/messageService'
import { uploadService } from '@/services/uploadService'
import { useMessagesStore } from '@/stores/messages'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatMoney, formatDateTime, formatDate, initials, orderNumber } from '@/utils/format'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'

const THREAD_POLL_MS = 10000

const props = defineProps({
  id: { type: String, required: true },
})
const emit = defineEmits(['changed'])

const auth = useAuthStore()
const messagesStore = useMessagesStore()
const toast = useToast()
const confirm = useConfirm()

const conv = ref(null)
const loading = ref(true)
const error = ref(null)
const scroller = ref(null)

const me = computed(() => auth.user?.id)
const disabled = computed(() => conv.value?.blocked.byMe || conv.value?.blocked.byThem)

async function scrollToEnd(smooth = false) {
  await nextTick()
  scroller.value?.scrollTo({ top: scroller.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}

async function markRead() {
  if (!conv.value?.unreadCount) return
  conv.value = { ...conv.value, unreadCount: 0 }
  try {
    await messageService.markRead(props.id)
    messagesStore.refreshUnread()
    emit('changed')
  } catch {
    /* not critical */
  }
}

async function load({ quiet = false } = {}) {
  if (!quiet) {
    loading.value = true
    error.value = null
  }
  try {
    const next = await messageService.get(props.id)
    const grew = (next.messages?.length || 0) !== (conv.value?.messages?.length || 0)
    conv.value = next
    if (grew || !quiet) scrollToEnd(quiet)
    markRead()
  } catch (err) {
    if (!quiet) error.value = err
  } finally {
    loading.value = false
  }
}

let timer = null
watch(
  () => props.id,
  () => {
    conv.value = null
    load()
    clearInterval(timer)
    timer = setInterval(() => {
      if (document.visibilityState === 'visible') load({ quiet: true })
    }, THREAD_POLL_MS)
  },
  { immediate: true },
)
onBeforeUnmount(() => clearInterval(timer))

// Day separators between messages.
const items = computed(() => {
  const out = []
  let lastDay = ''
  for (const m of conv.value?.messages || []) {
    const day = formatDate(m.at)
    if (day !== lastDay) out.push({ type: 'day', key: `d-${day}`, label: day })
    lastDay = day
    out.push({ type: 'message', key: m.id, m })
  }
  return out
})

// ---- Composer
const body = ref('')
const files = ref([])
const sending = ref(false)
const sendError = ref('')
const fileInput = ref(null)

function addFiles(e) {
  const picked = [...e.target.files].filter((f) => f.type.startsWith('image/')).slice(0, 4 - files.value.length)
  files.value = [...files.value, ...picked.map((file) => ({ id: `${file.name}-${file.size}-${Math.random()}`, url: URL.createObjectURL(file), file }))]
  e.target.value = ''
}
function removeFile(id) {
  const f = files.value.find((x) => x.id === id)
  if (f) URL.revokeObjectURL(f.url)
  files.value = files.value.filter((x) => x.id !== id)
}

async function send() {
  sendError.value = ''
  if (!body.value.trim() && !files.value.length) return
  sending.value = true
  try {
    const attachments = await Promise.all(files.value.map((f) => uploadService.upload(f.file).then((r) => r.url)))
    const message = await messageService.send(props.id, { body: body.value.trim(), attachments })
    conv.value = { ...conv.value, messages: [...conv.value.messages, message], updatedAt: message.at }
    files.value.forEach((f) => URL.revokeObjectURL(f.url))
    body.value = ''
    files.value = []
    if (message.masked) toast.info('Contact details hidden', 'Phone numbers, emails and links are shared after the buyer pays.')
    scrollToEnd(true)
    emit('changed')
  } catch (err) {
    sendError.value = err.fieldErrors?.body || err.message
    if (err.code === 'conversation_blocked') load({ quiet: true })
  } finally {
    sending.value = false
  }
}

function onKey(e) {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
    e.preventDefault()
    send()
  }
}

// ---- Block / report
async function toggleBlock() {
  if (conv.value.blocked.byMe) {
    conv.value = await messageService.unblock(props.id)
    toast.success(`${conv.value.other.name} unblocked`)
    return
  }
  const ok = await confirm({
    title: `Block ${conv.value.other.name}?`,
    message: 'Neither of you will be able to send messages here. Orders between you are not affected, and you can unblock later.',
    confirmText: 'Block',
    danger: true,
  })
  if (!ok) return
  conv.value = await messageService.block(props.id)
  toast.success(`${conv.value.other.name} blocked`)
}

const REPORT_REASONS = [
  { value: 'off_platform', label: 'Asking to pay or talk outside ReDevice' },
  { value: 'scam', label: 'Scam or fake listing' },
  { value: 'abusive', label: 'Abusive or threatening' },
  { value: 'spam', label: 'Spam' },
  { value: 'other', label: 'Something else' },
]
const reportOpen = ref(false)
const report = ref({ reason: '', details: '' })
const reportError = ref('')
const reporting = ref(false)
async function submitReport() {
  reportError.value = report.value.reason ? '' : 'Choose a reason.'
  if (reportError.value) return
  reporting.value = true
  try {
    await messageService.report(props.id, report.value)
    reportOpen.value = false
    report.value = { reason: '', details: '' }
    toast.success('Report sent', 'Our team will review this conversation. Thank you.')
  } catch (err) {
    toast.error('Couldn’t send the report', err.message)
  } finally {
    reporting.value = false
  }
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div v-if="loading && !conv" class="space-y-4 p-5" aria-busy="true">
      <BaseSkeleton class="h-14 w-2/3" />
      <BaseSkeleton class="ml-auto h-16 w-1/2" />
      <BaseSkeleton class="h-16 w-3/5" />
    </div>
    <EmptyState v-else-if="error?.status === 404 || error?.status === 403" compact title="Conversation not found" message="It may have been removed, or you’re not part of it." action-label="All messages" action-to="/dashboard/messages" />
    <ErrorState v-else-if="error" compact :message="error.message" @retry="load()" />

    <template v-else-if="conv">
      <!-- Header -->
      <header class="flex shrink-0 items-center gap-3 border-b border-line p-3 sm:p-4">
        <RouterLink to="/dashboard/messages" class="-ml-1 flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-surface lg:hidden" aria-label="Back to all messages">
          <ArrowLeft class="size-5" aria-hidden="true" />
        </RouterLink>
        <RouterLink v-if="conv.listing" :to="`/listing/${conv.listing.id}`" class="shrink-0">
          <img :src="conv.listing.photo" alt="" width="44" height="44" class="size-11 rounded-xl border border-line object-cover" />
        </RouterLink>
        <div class="min-w-0 flex-1">
          <h2 class="truncate font-semibold">{{ conv.other.name }}</h2>
          <p class="truncate text-xs text-muted">
            <RouterLink v-if="conv.listing" :to="`/listing/${conv.listing.id}`" class="hover:text-fg hover:underline">{{ conv.listing.title }}</RouterLink>
            <template v-if="conv.listing"> · {{ formatMoney(conv.listing.price) }}</template>
          </p>
        </div>
        <RouterLink v-if="conv.order" :to="`/dashboard/orders/${conv.order.id}`" class="hidden shrink-0 sm:block" :aria-label="`Order ${orderNumber(conv.order.id)}`">
          <StatusPill :status="conv.order.status" />
        </RouterLink>
        <div class="flex shrink-0">
          <button type="button" class="flex size-9 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg" :aria-label="`Report ${conv.other.name}`" title="Report" @click="reportOpen = true">
            <Flag class="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            :class="['flex size-9 items-center justify-center rounded-full hover:bg-surface', conv.blocked.byMe ? 'text-danger-strong' : 'text-muted hover:text-fg']"
            :aria-label="conv.blocked.byMe ? `Unblock ${conv.other.name}` : `Block ${conv.other.name}`"
            :title="conv.blocked.byMe ? 'Unblock' : 'Block'"
            @click="toggleBlock"
          >
            <Ban class="size-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <!-- Safety banner -->
      <p
        :class="['flex shrink-0 items-start gap-2 px-4 py-2.5 text-xs', conv.contactShared ? 'bg-success/8' : 'bg-highlight/20']"
        role="note"
      >
        <ShieldCheck v-if="conv.contactShared" class="mt-px size-4 shrink-0 text-success" aria-hidden="true" />
        <ShieldAlert v-else class="mt-px size-4 shrink-0" aria-hidden="true" />
        <span v-if="conv.contactShared">
          Order <RouterLink :to="`/dashboard/orders/${conv.order.id}`" class="font-mono font-semibold hover:underline">{{ orderNumber(conv.order.id) }}</RouterLink> is paid, so you can share contact details to arrange delivery or pickup. Never pay outside ReDevice.
        </span>
        <span v-else>
          For your safety, phone numbers, emails and links are hidden until the buyer pays through ReDevice. <strong>Never pay outside ReDevice</strong> — escrow can’t protect you there.
        </span>
      </p>

      <!-- Messages -->
      <div ref="scroller" class="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5" aria-live="polite" aria-label="Messages">
        <p v-if="!conv.messages.length" class="py-10 text-center text-sm text-muted">
          {{ conv.role === 'buyer' ? `Ask ${conv.other.name} anything about this device.` : 'No messages yet.' }}
        </p>
        <ol class="space-y-3">
          <li v-for="item in items" :key="item.key">
            <p v-if="item.type === 'day'" class="label-mono py-2 text-center text-[10px] text-muted">{{ item.label }}</p>

            <p v-else-if="item.m.role === 'system'" class="mx-auto max-w-md rounded-full bg-surface px-4 py-2 text-center text-xs text-muted">
              {{ item.m.body }}
            </p>

            <div v-else :class="['flex items-end gap-2', item.m.senderId === me && 'flex-row-reverse']">
              <span
                v-if="item.m.senderId !== me"
                class="flex size-7 shrink-0 items-center justify-center rounded-full bg-inverse text-[10px] font-bold text-inverse-fg"
                aria-hidden="true"
              >
                {{ initials(conv.other.name) }}
              </span>
              <div :class="['max-w-[80%] rounded-2xl px-4 py-2.5', item.m.senderId === me ? 'rounded-br-md bg-brand text-brand-fg' : 'rounded-bl-md bg-surface']">
                <span class="sr-only">{{ item.m.senderId === me ? 'You' : conv.other.name }}:</span>
                <p v-if="item.m.body" class="whitespace-pre-line break-words text-[15px]">{{ item.m.body }}</p>
                <ul v-if="item.m.attachments.length" class="mt-2 flex flex-wrap gap-2">
                  <li v-for="(a, i) in item.m.attachments" :key="i">
                    <a :href="a" target="_blank" rel="noopener" :aria-label="`Open photo ${i + 1}`">
                      <img :src="a" alt="" width="96" height="96" class="size-24 rounded-xl object-cover" />
                    </a>
                  </li>
                </ul>
                <p :class="['mt-1 flex items-center gap-1 text-[10px]', item.m.senderId === me ? 'justify-end text-brand-fg/75' : 'text-muted']">
                  <template v-if="item.m.masked"><EyeOff class="size-3" aria-hidden="true" /> Contact details hidden ·</template>
                  <time :datetime="item.m.at">{{ formatDateTime(item.m.at).split(', ').pop() }}</time>
                </p>
              </div>
            </div>
          </li>
        </ol>
      </div>

      <!-- Composer -->
      <div class="shrink-0 border-t border-line p-3 pb-safe">
        <p v-if="disabled" class="rounded-2xl bg-surface p-3 text-center text-sm text-muted">
          <template v-if="conv.blocked.byMe">You blocked {{ conv.other.name }}. <button type="button" class="font-semibold text-brand hover:underline" @click="toggleBlock">Unblock</button></template>
          <template v-else>Messages are turned off in this conversation.</template>
        </p>
        <form v-else novalidate @submit.prevent="send">
          <ul v-if="files.length" class="flex flex-wrap gap-2 pb-2">
            <li v-for="f in files" :key="f.id" class="relative">
              <img :src="f.url" alt="" class="size-14 rounded-lg object-cover" />
              <button type="button" class="absolute -right-1.5 -top-1.5 flex size-6 items-center justify-center rounded-full bg-inverse text-inverse-fg" aria-label="Remove photo" @click="removeFile(f.id)">
                <X class="size-3.5" aria-hidden="true" />
              </button>
            </li>
          </ul>
          <div class="flex items-end gap-2">
            <button
              type="button"
              class="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg disabled:opacity-40"
              :disabled="files.length >= 4"
              aria-label="Attach photos"
              @click="fileInput?.click()"
            >
              <Paperclip class="size-5" aria-hidden="true" />
            </button>
            <input ref="fileInput" type="file" accept="image/*" multiple class="sr-only" tabindex="-1" aria-hidden="true" @change="addFiles" />
            <label :for="`compose-${id}`" class="sr-only">Message {{ conv.other.name }}</label>
            <textarea
              :id="`compose-${id}`"
              v-model="body"
              rows="1"
              maxlength="2000"
              :placeholder="`Message ${conv.other.name}…`"
              :aria-invalid="sendError ? 'true' : undefined"
              :aria-describedby="sendError ? `compose-error-${id}` : `compose-hint-${id}`"
              class="max-h-40 min-h-11 flex-1 resize-none rounded-[22px] border border-line bg-bg px-4 py-2.5 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
              @keydown="onKey"
              @input="(e) => { e.target.style.height = 'auto'; e.target.style.height = `${e.target.scrollHeight}px` }"
            />
            <BaseButton type="submit" icon-only :loading="sending" :disabled="!body.trim() && !files.length" aria-label="Send message">
              <Send class="size-4" aria-hidden="true" />
            </BaseButton>
          </div>
          <p v-if="sendError" :id="`compose-error-${id}`" class="mt-2 text-sm text-danger" role="alert">{{ sendError }}</p>
          <p v-else :id="`compose-hint-${id}`" class="mt-1.5 hidden text-[11px] text-muted sm:block">Ctrl + Enter to send</p>
        </form>
      </div>

      <BaseModal v-model:open="reportOpen" size="sm" :title="`Report ${conv.other.name}`" description="Reports are private. Our team reviews every one.">
        <form id="report-form" class="space-y-4" novalidate @submit.prevent="submitReport">
          <BaseSelect v-model="report.reason" label="What’s wrong?" placeholder="Choose a reason" :options="REPORT_REASONS" :error="reportError" />
          <BaseTextarea v-model="report.details" label="Anything else? (optional)" :rows="3" :maxlength="1000" />
        </form>
        <template #footer="{ close }">
          <BaseButton variant="ghost" @click="close">Cancel</BaseButton>
          <BaseButton type="submit" form="report-form" variant="danger" :loading="reporting">Send report</BaseButton>
        </template>
      </BaseModal>
    </template>
  </div>
</template>
