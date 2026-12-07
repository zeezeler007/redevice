<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { MailCheck, CircleCheck, Clock, CircleAlert, LoaderCircle } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { USE_MOCKS } from '@/config/env'
import { emailError } from '@/utils/validators'
import { safeRedirect } from '@/utils/redirect'
import AuthHeading from '@/components/auth/AuthHeading.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const COOLDOWN = 60

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()

// 'inbox' | 'verifying' | 'success' | 'expired' | 'invalid'
const state = ref('inbox')
const message = ref('')
const manualEmail = ref('')
const manualError = ref('')

const email = computed(() => auth.user?.email || String(route.query.email || '') || manualEmail.value)
const continueTo = computed(() => safeRedirect(route.query.redirect))

// ---- Resend with a 60s cooldown
const cooldown = ref(route.query.sent ? COOLDOWN : 0)
const resending = ref(false)
let timer = null
function startCooldown(seconds = COOLDOWN) {
  cooldown.value = seconds
  clearInterval(timer)
  timer = setInterval(() => {
    cooldown.value -= 1
    if (cooldown.value <= 0) clearInterval(timer)
  }, 1000)
}
if (cooldown.value) startCooldown()
onBeforeUnmount(() => clearInterval(timer))

async function resend() {
  manualError.value = ''
  if (!auth.user && !route.query.email) {
    manualError.value = emailError(manualEmail.value)
    if (manualError.value) return
  }
  resending.value = true
  try {
    await auth.resendVerification(email.value)
    toast.success('Email sent', `We sent a new link to ${email.value}.`)
    state.value = 'inbox'
    startCooldown()
  } catch (err) {
    if (err.code === 'already_verified') {
      state.value = 'success'
    } else if (err.status === 429) {
      startCooldown(Number(err.message.match(/\d+/)?.[0]) || COOLDOWN)
      toast.warning('Please wait', err.message)
    } else {
      toast.error('Couldn’t send the email', err.message)
    }
  } finally {
    resending.value = false
  }
}

// ---- Verifying a link (?token=…)
async function verify(token) {
  state.value = 'verifying'
  try {
    await auth.verifyEmail(token, route.query.email || undefined)
    state.value = 'success'
  } catch (err) {
    message.value = err.message
    state.value = err.status === 410 ? 'expired' : 'invalid'
  }
}

watch(
  () => route.query.token,
  (token) => {
    if (token) verify(String(token))
    else state.value = auth.user?.emailVerified ? 'success' : 'inbox'
  },
  { immediate: true },
)

function simulateLink() {
  router.replace({ query: { ...route.query, token: 'demo', email: email.value || undefined } })
}
</script>

<template>
  <div>
    <!-- Verifying -->
    <div v-if="state === 'verifying'" class="flex flex-col items-center py-10 text-center" role="status">
      <LoaderCircle class="size-10 animate-spin text-brand" aria-hidden="true" />
      <p class="mt-4 font-semibold">Verifying your email…</p>
    </div>

    <!-- Success -->
    <div v-else-if="state === 'success'">
      <span class="mb-6 flex size-14 items-center justify-center rounded-full bg-success/12 text-success">
        <CircleCheck class="size-7" aria-hidden="true" />
      </span>
      <AuthHeading eyebrow="All set" title="Email verified" subtitle="Thanks for confirming. You can now buy, sell and get order updates by email." />
      <BaseButton v-if="auth.isAuthenticated" :to="continueTo" size="lg" block>Continue</BaseButton>
      <BaseButton v-else :to="{ path: '/login', query: route.query.redirect ? { redirect: route.query.redirect } : {} }" size="lg" block>Sign in</BaseButton>
    </div>

    <!-- Expired / invalid link -->
    <div v-else-if="state === 'expired' || state === 'invalid'">
      <span class="mb-6 flex size-14 items-center justify-center rounded-full bg-warning/15 text-warning">
        <Clock v-if="state === 'expired'" class="size-7" aria-hidden="true" />
        <CircleAlert v-else class="size-7" aria-hidden="true" />
      </span>
      <AuthHeading
        eyebrow="Verify email"
        :title="state === 'expired' ? 'Link expired' : 'Link not valid'"
        :subtitle="state === 'expired' ? 'Verification links last 24 hours. Request a new one and use it from the same device.' : 'This link is broken or has already been used. Request a fresh one below.'"
      />
      <div class="space-y-4">
        <BaseInput v-if="!auth.user && !route.query.email" v-model="manualEmail" label="Your email" type="email" autocomplete="email" :error="manualError" />
        <BaseButton size="lg" block :loading="resending" :disabled="cooldown > 0" @click="resend">
          {{ cooldown > 0 ? `Resend in ${cooldown}s` : 'Send a new link' }}
        </BaseButton>
      </div>
    </div>

    <!-- Check your inbox -->
    <div v-else>
      <span class="mb-6 flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
        <MailCheck class="size-7" aria-hidden="true" />
      </span>
      <AuthHeading eyebrow="Verify email" title="Check your inbox">
        <template v-if="email">We sent a link to <strong class="break-all text-fg">{{ email }}</strong>. Click it to verify your account.</template>
        <template v-else>We sent you a verification link. Click it to verify your account.</template>
      </AuthHeading>

      <FormAlert tone="info" class="mb-5">Can’t find it? Check your spam or promotions folder. The link expires in 24 hours.</FormAlert>

      <div class="space-y-3">
        <BaseInput v-if="!email" v-model="manualEmail" label="Your email" type="email" autocomplete="email" :error="manualError" />
        <BaseButton variant="outline" size="lg" block :loading="resending" :disabled="cooldown > 0" @click="resend">
          <span aria-live="polite">{{ cooldown > 0 ? `Resend email in ${cooldown}s` : 'Resend email' }}</span>
        </BaseButton>
        <BaseButton v-if="auth.isAuthenticated" :to="continueTo" variant="ghost" size="lg" block>I’ll do this later</BaseButton>
      </div>

      <button
        v-if="USE_MOCKS"
        type="button"
        class="label-mono mt-6 w-full rounded-full border border-dashed border-muted/50 px-4 py-3 text-muted hover:border-fg hover:text-fg"
        @click="simulateLink"
      >
        Dev · Simulate clicking the email link
      </button>
    </div>
  </div>
</template>
