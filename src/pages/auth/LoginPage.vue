<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { useForm } from '@/composables/useForm'
import { USE_MOCKS } from '@/config/env'
import { emailError } from '@/utils/validators'
import { safeRedirect } from '@/utils/redirect'
import AuthHeading from '@/components/auth/AuthHeading.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import PasswordField from '@/components/ui/PasswordField.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()

const redirect = computed(() => safeRedirect(route.query.redirect))
const registerLink = computed(() => ({ path: '/register', query: route.query.redirect ? { redirect: route.query.redirect } : {} }))

const { values, errors, formError, submitting, handleSubmit } = useForm(
  { email: '', password: '' },
  {
    validate: (v) => ({
      email: emailError(v.email),
      password: v.password ? '' : 'Enter your password.',
    }),
    submit: async (v) => {
      const user = await auth.login({ email: v.email.trim(), password: v.password })
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`)
      router.replace(redirect.value)
    },
  },
)

const DEMO_ACCOUNTS = [
  { label: 'Buyer', email: 'buyer@demo.com' },
  { label: 'Seller', email: 'seller@demo.com' },
]
function useDemo(email) {
  values.email = email
  values.password = 'demo1234'
}
</script>

<template>
  <div>
    <AuthHeading eyebrow="Sign in" title="Welcome back">
      New to ReDevice?
      <RouterLink :to="registerLink" class="font-semibold text-brand hover:underline">Create an account</RouterLink>
    </AuthHeading>

    <FormAlert v-if="route.query.reason === 'expired' && !formError" tone="info" class="mb-5">
      Your session expired. Please sign in again.
    </FormAlert>
    <FormAlert v-if="formError" class="mb-5">{{ formError }}</FormAlert>

    <form class="space-y-5" novalidate @submit.prevent="handleSubmit">
      <BaseInput v-model="values.email" label="Email" type="email" autocomplete="email" inputmode="email" :error="errors.email" required />
      <PasswordField v-model="values.password" autocomplete="current-password" :error="errors.password" required>
        <template #labelEnd>
          <RouterLink to="/forgot-password" class="text-sm font-semibold text-brand hover:underline">Forgot password?</RouterLink>
        </template>
      </PasswordField>
      <BaseButton type="submit" size="lg" block :loading="submitting">Sign in</BaseButton>
    </form>

    <div v-if="USE_MOCKS" class="mt-7 rounded-2xl border border-dashed border-line bg-surface p-4">
      <p class="label-mono text-muted">( Demo accounts · password demo1234 )</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button
          v-for="d in DEMO_ACCOUNTS"
          :key="d.email"
          type="button"
          class="rounded-full border border-line bg-bg px-3 py-1.5 font-mono text-xs hover:border-fg"
          @click="useDemo(d.email)"
        >
          {{ d.label }} · {{ d.email }}
        </button>
      </div>
      <p class="mt-3 text-xs text-muted">Sign in as <span class="font-mono">fail@test.com</span> to see the error state.</p>
    </div>
  </div>
</template>
