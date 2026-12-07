<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { CircleCheck, Clock, CircleAlert } from 'lucide-vue-next'
import { authService } from '@/services/authService'
import { useAuthStore } from '@/stores/auth'
import { useForm } from '@/composables/useForm'
import { passwordError } from '@/utils/validators'
import AuthHeading from '@/components/auth/AuthHeading.vue'
import PasswordField from '@/components/ui/PasswordField.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const auth = useAuthStore()

// 'checking' | 'form' | 'success' | 'expired' | 'invalid'
const state = ref('checking')

async function check(token) {
  if (!token) {
    state.value = 'invalid'
    return
  }
  state.value = 'checking'
  try {
    const res = await authService.validateResetToken(token)
    state.value = res.valid ? 'form' : res.reason === 'expired' ? 'expired' : 'invalid'
  } catch {
    state.value = 'invalid'
  }
}

watch(() => route.query.token, (t) => check(t ? String(t) : ''), { immediate: true })

const { values, errors, formError, submitting, handleSubmit } = useForm(
  { password: '', confirm: '' },
  {
    validate: (v) => ({
      password: passwordError(v.password),
      confirm: !v.confirm ? 'Confirm your new password.' : v.confirm !== v.password ? 'Passwords don’t match.' : '',
    }),
    submit: async (v) => {
      try {
        await authService.resetPassword({ token: String(route.query.token), password: v.password })
      } catch (err) {
        if (err.status === 410 || err.status === 400) {
          state.value = err.status === 410 ? 'expired' : 'invalid'
          return
        }
        throw err
      }
      // Every session is signed out after a reset, including this browser's.
      auth.clearSession('user')
      state.value = 'success'
    },
  },
)
</script>

<template>
  <div>
    <div v-if="state === 'checking'" class="space-y-4" aria-busy="true">
      <BaseSkeleton class="h-12 w-2/3" />
      <BaseSkeleton variant="line" :lines="2" />
      <BaseSkeleton class="h-12 w-full" />
      <BaseSkeleton class="h-12 w-full" />
    </div>

    <div v-else-if="state === 'success'">
      <span class="mb-6 flex size-14 items-center justify-center rounded-full bg-success/12 text-success">
        <CircleCheck class="size-7" aria-hidden="true" />
      </span>
      <AuthHeading eyebrow="Reset password" title="Password updated" subtitle="You’ve been signed out everywhere. Sign in with your new password." />
      <BaseButton to="/login" size="lg" block>Sign in</BaseButton>
    </div>

    <div v-else-if="state === 'expired' || state === 'invalid'">
      <span class="mb-6 flex size-14 items-center justify-center rounded-full bg-warning/15 text-warning">
        <Clock v-if="state === 'expired'" class="size-7" aria-hidden="true" />
        <CircleAlert v-else class="size-7" aria-hidden="true" />
      </span>
      <AuthHeading
        eyebrow="Reset password"
        :title="state === 'expired' ? 'Link expired' : 'Link not valid'"
        :subtitle="state === 'expired' ? 'Reset links last 1 hour. Request a new one to continue.' : 'This reset link is broken or has already been used.'"
      />
      <BaseButton to="/forgot-password" size="lg" block>Request a new link</BaseButton>
    </div>

    <div v-else>
      <AuthHeading eyebrow="Reset password" title="Choose a new password" subtitle="Pick something you haven’t used on ReDevice before." />
      <FormAlert v-if="formError" class="mb-5">{{ formError }}</FormAlert>
      <form class="space-y-5" novalidate @submit.prevent="handleSubmit">
        <PasswordField v-model="values.password" label="New password" autocomplete="new-password" show-strength :error="errors.password" required />
        <PasswordField v-model="values.confirm" label="Confirm new password" autocomplete="new-password" :error="errors.confirm" required />
        <BaseButton type="submit" size="lg" block :loading="submitting">Update password</BaseButton>
      </form>
    </div>
  </div>
</template>
