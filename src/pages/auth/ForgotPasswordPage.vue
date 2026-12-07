<script setup>
import { ref } from 'vue'
import { MailCheck } from 'lucide-vue-next'
import { authService } from '@/services/authService'
import { useForm } from '@/composables/useForm'
import { USE_MOCKS } from '@/config/env'
import { emailError } from '@/utils/validators'
import AuthHeading from '@/components/auth/AuthHeading.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const sentTo = ref('')

const { values, errors, formError, submitting, handleSubmit } = useForm(
  { email: '' },
  {
    validate: (v) => ({ email: emailError(v.email) }),
    submit: async (v) => {
      await authService.forgotPassword(v.email.trim())
      sentTo.value = v.email.trim()
    },
  },
)
</script>

<template>
  <div>
    <div v-if="sentTo">
      <span class="mb-6 flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand">
        <MailCheck class="size-7" aria-hidden="true" />
      </span>
      <AuthHeading eyebrow="Reset password" title="Check your email">
        If an account exists for <strong class="break-all text-fg">{{ sentTo }}</strong>, we’ve sent a link to reset your password. It expires in 1 hour.
      </AuthHeading>
      <div class="space-y-3">
        <BaseButton to="/login" size="lg" block>Back to sign in</BaseButton>
        <BaseButton variant="ghost" size="lg" block @click="sentTo = ''">Use a different email</BaseButton>
      </div>
      <RouterLink
        v-if="USE_MOCKS"
        to="/reset-password?token=demo"
        class="label-mono mt-6 block w-full rounded-full border border-dashed border-muted/50 px-4 py-3 text-center text-muted hover:border-fg hover:text-fg"
      >
        Dev · Open the demo reset link
      </RouterLink>
    </div>

    <div v-else>
      <AuthHeading eyebrow="Reset password" title="Forgot password?" subtitle="Enter the email you signed up with and we’ll send you a reset link." />
      <FormAlert v-if="formError" class="mb-5">{{ formError }}</FormAlert>
      <form class="space-y-5" novalidate @submit.prevent="handleSubmit">
        <BaseInput v-model="values.email" label="Email" type="email" autocomplete="email" inputmode="email" :error="errors.email" required />
        <BaseButton type="submit" size="lg" block :loading="submitting">Send reset link</BaseButton>
      </form>
      <p class="mt-6 text-center text-sm text-muted">
        Remembered it? <RouterLink to="/login" class="font-semibold text-brand hover:underline">Sign in</RouterLink>
      </p>
    </div>
  </div>
</template>
