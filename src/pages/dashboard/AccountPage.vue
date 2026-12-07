<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Camera, Landmark } from 'lucide-vue-next'
import { accountService } from '@/services/accountService'
import { uploadService } from '@/services/uploadService'
import { useAuthStore } from '@/stores/auth'
import { useForm } from '@/composables/useForm'
import { useToast } from '@/composables/useToast'
import { emailError, passwordError } from '@/utils/validators'
import { initials } from '@/utils/format'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import PasswordField from '@/components/ui/PasswordField.vue'
import BaseSwitch from '@/components/ui/BaseSwitch.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const user = () => auth.user

// ---- Profile
const profile = useForm(
  { name: user().name, phone: user().phone || '', location: user().location || '' },
  {
    validate: (v) => ({
      name: v.name.trim() ? '' : 'Enter your name.',
      phone: v.phone && !/^\+?[\d\s()-]{7,20}$/.test(v.phone) ? 'Enter a valid phone number.' : '',
    }),
    submit: async (v) => {
      auth.setUser(await accountService.updateProfile({ name: v.name.trim(), phone: v.phone.trim(), location: v.location.trim() }))
      toast.success('Profile saved')
    },
  },
)

const avatarInput = ref(null)
const uploadingAvatar = ref(false)
async function changeAvatar(e) {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  uploadingAvatar.value = true
  try {
    const { url } = await uploadService.upload(file)
    auth.setUser(await accountService.updateProfile({ avatarUrl: url }))
    toast.success('Photo updated')
  } catch (err) {
    toast.error('Couldn’t update your photo', err.fieldErrors?.file || err.message)
  } finally {
    uploadingAvatar.value = false
  }
}
async function removeAvatar() {
  auth.setUser(await accountService.updateProfile({ avatarUrl: '' }))
  toast.success('Photo removed')
}

// ---- Email
const email = useForm(
  { email: user().email },
  {
    validate: (v) => ({ email: emailError(v.email) }),
    submit: async (v) => {
      if (v.email.trim().toLowerCase() === auth.user.email) return toast.info('That’s already your email')
      auth.setUser(await accountService.updateEmail(v.email.trim()))
      toast.success('Email updated', `We sent a verification link to ${auth.user.email}.`)
    },
  },
)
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

// ---- Password
const password = useForm(
  { currentPassword: '', newPassword: '', confirm: '' },
  {
    validate: (v) => ({
      currentPassword: v.currentPassword ? '' : 'Enter your current password.',
      newPassword: passwordError(v.newPassword),
      confirm: v.confirm !== v.newPassword ? 'Passwords don’t match.' : '',
    }),
    submit: async (v) => {
      await accountService.changePassword({ currentPassword: v.currentPassword, newPassword: v.newPassword })
      password.reset({ currentPassword: '', newPassword: '', confirm: '' })
      toast.success('Password changed')
    },
  },
)

// ---- Payout account
const banks = ref([])
onMounted(async () => {
  banks.value = await accountService.banks().catch(() => [])
})
const editingBank = ref(!user().payoutAccount)
const bankOptions = computed(() => banks.value.map((b) => ({ value: b.code, label: b.name })))
// Two steps, like the backend: verify (Paystack looks up the account name), then save.
const resolved = ref(null) // { accountName, accountNumber, bankCode }
const payout = useForm(
  { bankCode: user().payoutAccount?.bankCode || '', accountNumber: '' },
  {
    validate: (v) => ({
      bankCode: v.bankCode ? '' : 'Choose your bank.',
      accountNumber: /^\d{10}$/.test(v.accountNumber) ? '' : 'Enter your 10-digit NUBAN account number.',
    }),
    submit: async (v) => {
      if (!resolved.value) {
        resolved.value = await accountService.resolveBankAccount({ bankCode: v.bankCode, accountNumber: v.accountNumber })
        return
      }
      auth.setUser(await accountService.updatePayoutAccount({ bankCode: v.bankCode, accountNumber: v.accountNumber }))
      payout.values.accountNumber = ''
      resolved.value = null
      editingBank.value = false
      toast.success('Payout details saved', `Payouts will go to •••• ${auth.user.payoutAccount.last4}.`)
    },
  },
)
// Changing the bank or number means verifying again.
watch(
  () => [payout.values.bankCode, payout.values.accountNumber],
  () => (resolved.value = null),
)

// ---- Notifications
const prefs = ref({ ...user().notificationPrefs })
const savingPrefs = ref(false)
const PREF_LABELS = [
  { key: 'orderUpdates', label: 'Order updates', description: 'Payments, shipping, delivery and payouts.' },
  { key: 'messages', label: 'Messages', description: 'New messages from buyers, sellers and our team.' },
  { key: 'auctionAlerts', label: 'Auction alerts', description: 'Outbid notices and auctions ending soon.' },
  { key: 'priceDrops', label: 'Price drops', description: 'When a saved device gets cheaper.' },
  { key: 'marketing', label: 'News and offers', description: 'Occasional emails about ReDevice.' },
]
async function savePrefs() {
  savingPrefs.value = true
  try {
    auth.setUser(await accountService.updateNotifications(prefs.value))
    toast.success('Notification preferences saved')
  } catch (err) {
    toast.error('Couldn’t save preferences', err.message)
  } finally {
    savingPrefs.value = false
  }
}

// Keep the forms in sync if the user changes elsewhere (e.g. verified in another tab).
watch(
  () => auth.user?.emailVerified,
  () => {
    if (auth.user) email.values.email = auth.user.email
  },
)

// ---- Delete account
const deleteOpen = ref(false)
const del = useForm(
  { password: '' },
  {
    validate: (v) => ({ password: v.password ? '' : 'Enter your password to confirm.' }),
    submit: async (v) => {
      await accountService.deleteAccount(v.password)
      deleteOpen.value = false
      auth.clearSession('user')
      toast.success('Account deleted', 'Sorry to see you go.')
      router.push('/')
    },
  },
)
</script>

<template>
  <div v-if="auth.user" class="max-w-3xl">
    <DashHeader eyebrow="Settings" title="Account" description="Each section saves on its own." />

    <div class="space-y-6">
      <!-- Profile -->
      <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-7" aria-labelledby="profile-title">
        <h2 id="profile-title" class="text-xl font-bold">Profile</h2>
        <div class="mt-5 flex items-center gap-4">
          <span class="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-highlight text-2xl font-bold text-highlight-fg">
            <img v-if="auth.user.avatarUrl" :src="auth.user.avatarUrl" alt="Your profile photo" class="size-full object-cover" />
            <template v-else>{{ initials(auth.user.name) }}</template>
          </span>
          <div class="flex flex-wrap gap-2">
            <BaseButton variant="outline" size="sm" :loading="uploadingAvatar" @click="avatarInput?.click()"><Camera class="size-4" aria-hidden="true" /> Change photo</BaseButton>
            <BaseButton v-if="auth.user.avatarUrl" variant="ghost" size="sm" @click="removeAvatar">Remove</BaseButton>
            <input ref="avatarInput" type="file" accept="image/*" class="sr-only" tabindex="-1" aria-hidden="true" @change="changeAvatar" />
          </div>
        </div>
        <form class="mt-6 grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="profile.handleSubmit">
          <FormAlert v-if="profile.formError.value" class="sm:col-span-2">{{ profile.formError.value }}</FormAlert>
          <BaseInput v-model="profile.values.name" class="sm:col-span-2" label="Display name" autocomplete="name" :error="profile.errors.value.name" required />
          <BaseInput v-model="profile.values.phone" label="Phone" type="tel" autocomplete="tel" :error="profile.errors.value.phone" />
          <BaseInput v-model="profile.values.location" label="Location" placeholder="e.g. Ikeja, Lagos" autocomplete="address-level2" helper="Shown on your listings." />
          <div class="sm:col-span-2"><BaseButton type="submit" :loading="profile.submitting.value">Save profile</BaseButton></div>
        </form>
      </section>

      <!-- Email -->
      <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-7" aria-labelledby="email-title">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 id="email-title" class="text-xl font-bold">Email</h2>
          <StatusPill :status="auth.user.emailVerified ? 'active' : 'pending'" :label="auth.user.emailVerified ? 'Verified' : 'Not verified'" />
        </div>
        <FormAlert v-if="!auth.user.emailVerified" tone="info" class="mt-4">
          <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
            Check your inbox for the verification link.
            <button type="button" class="font-semibold text-brand hover:underline disabled:opacity-50" :disabled="resending" @click="resend">{{ resending ? 'Sending…' : 'Resend email' }}</button>
          </span>
        </FormAlert>
        <form class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start" novalidate @submit.prevent="email.handleSubmit">
          <BaseInput
            v-model="email.values.email"
            class="flex-1"
            label="Email address"
            type="email"
            autocomplete="email"
            helper="Changing it means verifying the new address."
            :error="email.errors.value.email || email.formError.value"
          />
          <BaseButton type="submit" variant="outline" class="sm:mt-7" :loading="email.submitting.value">Update email</BaseButton>
        </form>
      </section>

      <!-- Password -->
      <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-7" aria-labelledby="password-title">
        <h2 id="password-title" class="text-xl font-bold">Change password</h2>
        <form class="mt-5 space-y-4" novalidate @submit.prevent="password.handleSubmit">
          <FormAlert v-if="password.formError.value">{{ password.formError.value }}</FormAlert>
          <PasswordField v-model="password.values.currentPassword" label="Current password" autocomplete="current-password" :error="password.errors.value.currentPassword" />
          <div class="grid gap-4 sm:grid-cols-2">
            <PasswordField v-model="password.values.newPassword" label="New password" autocomplete="new-password" show-strength :error="password.errors.value.newPassword" />
            <PasswordField v-model="password.values.confirm" label="Confirm new password" autocomplete="new-password" :error="password.errors.value.confirm" />
          </div>
          <BaseButton type="submit" :loading="password.submitting.value">Change password</BaseButton>
        </form>
      </section>

      <!-- Payout -->
      <section id="payout" class="scroll-mt-32 rounded-[var(--radius-card)] border border-line p-5 sm:p-7" aria-labelledby="payout-title">
        <h2 id="payout-title" class="text-xl font-bold">Payout details</h2>
        <p class="mt-1 text-sm text-muted">Where your sales are paid. Account numbers are stored securely and only the last 4 digits are shown.</p>
        <div v-if="auth.user.payoutAccount && !editingBank" class="mt-5 flex flex-wrap items-center gap-4 rounded-2xl bg-surface p-4">
          <Landmark class="size-6 shrink-0 text-muted" aria-hidden="true" />
          <div class="min-w-0 flex-1">
            <p class="font-semibold">{{ auth.user.payoutAccount.bankName }}</p>
            <p class="font-mono text-sm text-muted">{{ auth.user.payoutAccount.accountName }} · •••• {{ auth.user.payoutAccount.last4 }}</p>
          </div>
          <BaseButton variant="outline" size="sm" @click="editingBank = true">Change</BaseButton>
        </div>
        <form v-else class="mt-5 grid gap-4 sm:grid-cols-2" novalidate @submit.prevent="payout.handleSubmit">
          <FormAlert v-if="payout.formError.value" class="sm:col-span-2">{{ payout.formError.value }}</FormAlert>
          <BaseSelect v-model="payout.values.bankCode" label="Bank" placeholder="Choose your bank" :options="bankOptions" :error="payout.errors.value.bankCode" required />
          <BaseInput
            v-model="payout.values.accountNumber"
            label="Account number"
            mono
            inputmode="numeric"
            maxlength="10"
            autocomplete="off"
            placeholder="10 digits"
            :error="payout.errors.value.accountNumber"
            required
          />
          <div v-if="resolved" class="flex items-center gap-3 rounded-2xl border border-success/40 bg-success/8 p-4 sm:col-span-2" role="status">
            <Landmark class="size-5 shrink-0 text-success" aria-hidden="true" />
            <div>
              <p class="label-mono text-muted">Account name</p>
              <p class="font-semibold">{{ resolved.accountName }}</p>
            </div>
          </div>
          <p v-else class="text-sm text-muted sm:col-span-2">We’ll check the account with your bank and show the name on it before saving.</p>
          <div class="flex gap-2 sm:col-span-2">
            <BaseButton type="submit" :loading="payout.submitting.value">{{ resolved ? 'Save payout details' : 'Verify account' }}</BaseButton>
            <BaseButton v-if="auth.user.payoutAccount" variant="ghost" @click="editingBank = false">Cancel</BaseButton>
          </div>
        </form>
      </section>

      <!-- Notifications -->
      <section class="rounded-[var(--radius-card)] border border-line p-5 sm:p-7" aria-labelledby="notif-title">
        <h2 id="notif-title" class="text-xl font-bold">Email notifications</h2>
        <div class="mt-5 divide-y divide-line">
          <div v-for="p in PREF_LABELS" :key="p.key" class="py-4 first:pt-0">
            <BaseSwitch v-model="prefs[p.key]" :label="p.label" :description="p.description" />
          </div>
        </div>
        <BaseButton class="mt-2" :loading="savingPrefs" @click="savePrefs">Save preferences</BaseButton>
      </section>

      <!-- Danger zone -->
      <section class="rounded-[var(--radius-card)] border border-danger/40 p-5 sm:p-7" aria-labelledby="delete-title">
        <h2 id="delete-title" class="text-xl font-bold text-danger-strong">Danger zone</h2>
        <p class="mt-2 text-sm text-muted">Deleting your account removes your profile and active listings. Finish or resolve any orders in progress first. Records of completed sales are kept as required by law.</p>
        <BaseButton variant="danger" class="mt-4" @click="deleteOpen = true">Delete account</BaseButton>
      </section>
    </div>

    <BaseModal v-model:open="deleteOpen" size="sm" title="Delete your account?" description="This can’t be undone.">
      <form id="delete-form" class="space-y-4" novalidate @submit.prevent="del.handleSubmit">
        <FormAlert v-if="del.formError.value">{{ del.formError.value }}</FormAlert>
        <PasswordField v-model="del.values.password" label="Your password" autocomplete="current-password" :error="del.errors.value.password" />
      </form>
      <template #footer="{ close }">
        <BaseButton variant="ghost" @click="close">Cancel</BaseButton>
        <BaseButton type="submit" form="delete-form" variant="danger" :loading="del.submitting.value">Delete account</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>
