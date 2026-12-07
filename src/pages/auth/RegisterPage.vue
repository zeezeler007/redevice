<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useForm } from '@/composables/useForm'
import { emailError, passwordError } from '@/utils/validators'
import AuthHeading from '@/components/auth/AuthHeading.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import PasswordField from '@/components/ui/PasswordField.vue'
import BaseCheckbox from '@/components/ui/BaseCheckbox.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const loginLink = computed(() => ({ path: '/login', query: route.query.redirect ? { redirect: route.query.redirect } : {} }))

const { values, errors, formError, submitting, handleSubmit } = useForm(
  { name: '', email: '', password: '', confirm: '', terms: false },
  {
    validate: (v) => ({
      name: v.name.trim() ? '' : 'Enter your name.',
      email: emailError(v.email),
      password: passwordError(v.password),
      confirm: !v.confirm ? 'Confirm your password.' : v.confirm !== v.password ? 'Passwords don’t match.' : '',
      terms: v.terms ? '' : 'You need to accept the Terms and Privacy policy to continue.',
    }),
    submit: async (v) => {
      const user = await auth.register({ name: v.name.trim(), email: v.email.trim(), password: v.password })
      router.push({ path: '/verify-email', query: { email: user.email, sent: '1', ...(route.query.redirect ? { redirect: route.query.redirect } : {}) } })
    },
  },
)
</script>

<template>
  <div>
    <AuthHeading eyebrow="Create account" title="Join ReDevice">
      Already have an account?
      <RouterLink :to="loginLink" class="font-semibold text-brand hover:underline">Sign in</RouterLink>
    </AuthHeading>

    <FormAlert v-if="formError" class="mb-5">{{ formError }}</FormAlert>

    <form class="space-y-5" novalidate @submit.prevent="handleSubmit">
      <BaseInput v-model="values.name" label="Display name" autocomplete="name" helper="Shown to buyers and sellers. You can use your name or a shop name." :error="errors.name" required />
      <BaseInput v-model="values.email" label="Email" type="email" autocomplete="email" inputmode="email" :error="errors.email" required />
      <PasswordField
        v-model="values.password"
        autocomplete="new-password"
        show-strength
        helper="At least 8 characters. A mix of letters, numbers and symbols is stronger."
        :error="errors.password"
        required
      />
      <PasswordField v-model="values.confirm" label="Confirm password" autocomplete="new-password" :error="errors.confirm" required />
      <BaseCheckbox v-model="values.terms" :error="errors.terms">
        I agree to the
        <a href="/terms" target="_blank" rel="noopener" class="font-semibold text-brand hover:underline">Terms</a>
        and
        <a href="/privacy" target="_blank" rel="noopener" class="font-semibold text-brand hover:underline">Privacy policy</a>
      </BaseCheckbox>
      <BaseButton type="submit" size="lg" block :loading="submitting">Create account</BaseButton>
    </form>
  </div>
</template>
