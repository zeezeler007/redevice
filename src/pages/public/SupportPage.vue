<script setup>
import { ref } from 'vue'
import { CircleHelp, Mail, MessageSquareText, CircleCheck, Scale, Paperclip, X } from 'lucide-vue-next'
import { supportService } from '@/services/supportService'
import { uploadService } from '@/services/uploadService'
import { useAuthStore } from '@/stores/auth'
import { useForm } from '@/composables/useForm'
import { SUPPORT_EMAIL, SUPPORT_TOPICS } from '@/config/support'
import { emailError } from '@/utils/validators'
import { parseOrderNumber } from '@/utils/format'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const auth = useAuthStore()
const ticket = ref(null)
const attachment = ref(null) // { file, url, name }
const attachError = ref('')
const fileInput = ref(null)

function pickFile(e) {
  const file = e.target.files[0]
  e.target.value = ''
  attachError.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) return (attachError.value = 'Attach an image, such as a screenshot or photo.')
  if (file.size > 10 * 1024 * 1024) return (attachError.value = 'Images must be under 10MB.')
  if (attachment.value) URL.revokeObjectURL(attachment.value.url)
  attachment.value = { file, url: URL.createObjectURL(file), name: file.name }
}
function removeFile() {
  URL.revokeObjectURL(attachment.value.url)
  attachment.value = null
}

const { values, errors, formError, submitting, handleSubmit, reset } = useForm(
  { name: auth.user?.name || '', email: auth.user?.email || '', topic: '', orderId: '', message: '' },
  {
    validate: (v) => ({
      name: v.name.trim() ? '' : 'Enter your name.',
      email: emailError(v.email),
      topic: v.topic ? '' : 'Choose a topic.',
      orderId: v.orderId && !parseOrderNumber(v.orderId) ? 'Order numbers look like RD-00012.' : '',
      message: v.message.trim().length < 10 ? 'Tell us a bit more (at least 10 characters).' : '',
    }),
    submit: async (v) => {
      const uploaded = attachment.value ? (await uploadService.upload(attachment.value.file)).url : undefined
      ticket.value = await supportService.createTicket({
        name: v.name.trim(),
        email: v.email.trim(),
        topic: v.topic,
        orderId: parseOrderNumber(v.orderId) ?? undefined,
        message: v.message.trim(),
        attachment: uploaded,
      })
      if (attachment.value) removeFile()
    },
  },
)

function newTicket() {
  ticket.value = null
  reset({ name: auth.user?.name || '', email: auth.user?.email || '', topic: '', orderId: '', message: '' })
}

const OPTIONS = [
  { icon: CircleHelp, title: 'Browse the FAQ', text: 'Most answers are already there.', to: '/faq', cta: 'Read the FAQ' },
  { icon: Mail, title: 'Email us', text: SUPPORT_EMAIL, href: `mailto:${SUPPORT_EMAIL}`, cta: 'Send an email' },
  { icon: MessageSquareText, title: 'Contact form', text: 'We reply within 24 hours.', href: '#contact-form', cta: 'Fill in the form' },
]
</script>

<template>
  <div class="container-page py-10 lg:py-16">
    <header class="max-w-3xl">
      <p class="label-mono text-muted">( Support )</p>
      <h1 class="display mt-3 text-[clamp(3rem,9vw,6.5rem)]">How can we help?</h1>
    </header>

    <ul class="mt-10 grid gap-3 md:grid-cols-3">
      <li v-for="o in OPTIONS" :key="o.title">
        <component
          :is="o.to ? 'RouterLink' : 'a'"
          :to="o.to"
          :href="o.href"
          class="group flex h-full flex-col rounded-[var(--radius-card)] border border-line p-5 transition hover:-translate-y-0.5 hover:border-fg/30"
        >
          <component :is="o.icon" class="size-6 text-brand" aria-hidden="true" />
          <span class="mt-4 text-lg font-bold">{{ o.title }}</span>
          <span class="mt-1 break-words text-muted">{{ o.text }}</span>
          <span class="mt-4 text-sm font-semibold text-brand group-hover:underline">{{ o.cta }} →</span>
        </component>
      </li>
    </ul>

    <div class="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section id="contact-form" class="scroll-mt-32 rounded-[var(--radius-card)] border border-line p-5 sm:p-8" aria-labelledby="form-title">
        <div v-if="ticket" class="py-6 text-center" role="status">
          <span class="mx-auto flex size-14 items-center justify-center rounded-full bg-success/12 text-success"><CircleCheck class="size-7" aria-hidden="true" /></span>
          <h2 id="form-title" class="display mt-5 text-4xl">Message sent</h2>
          <p class="mt-3 text-muted">Your ticket number is</p>
          <p class="mt-1 font-mono text-2xl font-bold tracking-wider">{{ ticket.ticketNumber }}</p>
          <p class="mx-auto mt-3 max-w-sm text-muted">We’ll reply to {{ values.email }} {{ ticket.expectedResponse }}. Quote your ticket number if you write again.</p>
          <BaseButton variant="outline" class="mt-6" @click="newTicket">Send another message</BaseButton>
        </div>

        <template v-else>
          <h2 id="form-title" class="text-2xl font-bold">Send us a message</h2>
          <form class="mt-6 grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="handleSubmit">
            <FormAlert v-if="formError" class="sm:col-span-2">{{ formError }}</FormAlert>
            <BaseInput v-model="values.name" label="Name" autocomplete="name" :error="errors.name" required />
            <BaseInput v-model="values.email" label="Email" type="email" autocomplete="email" :error="errors.email" required />
            <BaseSelect v-model="values.topic" label="Topic" placeholder="Choose a topic" :options="SUPPORT_TOPICS" :error="errors.topic" required />
            <BaseInput v-model="values.orderId" label="Order number (optional)" mono placeholder="RD-00012" :error="errors.orderId" />
            <BaseTextarea v-model="values.message" class="sm:col-span-2" label="Message" :rows="6" :maxlength="3000" :error="errors.message" required />
            <div class="sm:col-span-2">
              <p class="text-sm font-medium">Attachment (optional)</p>
              <div v-if="attachment" class="mt-2 flex items-center gap-3 rounded-xl border border-line p-2 pr-3">
                <img :src="attachment.url" alt="" class="size-12 rounded-lg object-cover" />
                <span class="min-w-0 flex-1 truncate text-sm">{{ attachment.name }}</span>
                <button type="button" class="flex size-8 items-center justify-center rounded-full hover:bg-surface" aria-label="Remove attachment" @click="removeFile"><X class="size-4" /></button>
              </div>
              <button v-else type="button" class="mt-2 inline-flex items-center gap-2 rounded-full border border-dashed border-line px-4 py-2.5 text-sm font-medium hover:border-fg" @click="fileInput?.click()">
                <Paperclip class="size-4" aria-hidden="true" /> Attach a screenshot or photo
              </button>
              <input ref="fileInput" type="file" accept="image/*" class="sr-only" tabindex="-1" aria-hidden="true" @change="pickFile" />
              <p v-if="attachError" class="mt-2 text-sm text-danger" role="alert">{{ attachError }}</p>
            </div>
            <div class="sm:col-span-2"><BaseButton type="submit" size="lg" :loading="submitting">Send message</BaseButton></div>
          </form>
        </template>
      </section>

      <aside class="lg:sticky lg:top-36 lg:self-start">
        <div class="rounded-[var(--radius-card)] bg-highlight p-6 text-highlight-fg">
          <Scale class="size-7" aria-hidden="true" />
          <h2 class="mt-4 text-xl font-bold">Problem with an order?</h2>
          <p class="mt-2 opacity-80">Not as described, damaged or never arrived? Open a dispute from the order page. Your payment stays frozen until it’s sorted.</p>
          <RouterLink to="/dashboard/orders" class="mt-5 inline-flex h-11 items-center rounded-full bg-[#0b0b0c] px-5 font-semibold text-white hover:opacity-90">Go to my orders</RouterLink>
          <RouterLink to="/returns" class="mt-3 block text-sm font-semibold underline">Read the Returns policy</RouterLink>
        </div>
      </aside>
    </div>
  </div>
</template>
