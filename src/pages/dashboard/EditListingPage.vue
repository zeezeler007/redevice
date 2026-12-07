<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Lock, ExternalLink } from 'lucide-vue-next'
import { listingService } from '@/services/listingService'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { usePageMeta } from '@/composables/usePageMeta'
import { emptyForm, fromListing, validateAll, uploadNewPhotos, toPayload } from '@/components/listing-form/listingForm'
import DeviceSection from '@/components/listing-form/DeviceSection.vue'
import ConditionSection from '@/components/listing-form/ConditionSection.vue'
import PhotosSection from '@/components/listing-form/PhotosSection.vue'
import PricingSection from '@/components/listing-form/PricingSection.vue'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const confirm = useConfirm()

const listing = ref(null)
const loading = ref(true)
const loadError = ref(null)
const form = reactive(emptyForm())
const errors = ref({})
const formError = ref('')
const saving = ref(null) // 'save' | 'publish' | 'delete'

usePageMeta(() => (listing.value ? `Edit ${listing.value.title || 'draft'}` : 'Edit listing'))

async function load() {
  loading.value = true
  loadError.value = null
  try {
    listing.value = await listingService.get(String(route.params.id))
    Object.assign(form, fromListing(listing.value))
  } catch (err) {
    loadError.value = err
  } finally {
    loading.value = false
  }
}
watch(() => route.params.id, (id) => id && route.name === 'edit-listing' && load(), { immediate: true })

const isDraft = computed(() => listing.value?.status === 'draft')
const lockReason = computed(() => {
  const l = listing.value
  if (!l) return ''
  if (l.status === 'sold') return 'This device has sold, so its details are locked to match what the buyer paid for.'
  if (l.type === 'auction' && l.auction?.bidCount) return 'This auction already has bids, so its details are locked to keep it fair for bidders.'
  return ''
})

async function focusError() {
  await nextTick()
  document.querySelector('[aria-invalid="true"]')?.focus()
}

async function save(publish = false) {
  formError.value = ''
  errors.value = isDraft.value && !publish ? (form.brand ? {} : { brand: 'Choose a brand.' }) : validateAll(form)
  if (Object.keys(errors.value).length) return focusError()
  saving.value = publish ? 'publish' : 'save'
  try {
    await uploadNewPhotos(form)
    // Only restart an auction's clock when it's being created (draft) or newly switched to auction.
    const includeDuration = isDraft.value || listing.value.type !== 'auction'
    const payload = { ...toPayload(form, { includeDuration }), ...(publish ? { status: 'active' } : {}) }
    listing.value = await listingService.update(listing.value.id, payload)
    Object.assign(form, fromListing(listing.value))
    if (publish) {
      toast.success('Listing published', 'It’s live and buyers can see it now.', { action: { label: 'View listing', to: `/listing/${listing.value.id}` } })
      router.push('/dashboard/listings')
    } else {
      toast.success(isDraft.value ? 'Draft saved' : 'Changes saved', isDraft.value ? '' : 'Your listing has been updated.')
    }
  } catch (err) {
    if (Object.keys(err.fieldErrors || {}).length) {
      errors.value = err.fieldErrors
      focusError()
    } else {
      formError.value = err.message
    }
  } finally {
    saving.value = null
  }
}

async function remove() {
  const ok = await confirm({
    title: 'Delete this listing?',
    message: 'It will be removed for good and buyers won’t be able to find it. This can’t be undone.',
    confirmText: 'Delete listing',
    danger: true,
  })
  if (!ok) return
  saving.value = 'delete'
  try {
    await listingService.remove(listing.value.id)
    toast.success('Listing deleted')
    router.push('/dashboard/listings')
  } catch (err) {
    toast.error('Couldn’t delete the listing', err.message)
  } finally {
    saving.value = null
  }
}

const SECTIONS = [
  { id: 'device', title: 'Device', component: DeviceSection },
  { id: 'condition', title: 'Condition', component: ConditionSection },
  { id: 'photos', title: 'Photos', component: PhotosSection },
  { id: 'pricing', title: 'Pricing', component: PricingSection },
]
</script>

<template>
  <div>
    <div v-if="loading" class="space-y-6" aria-busy="true">
      <BaseSkeleton class="h-16 w-2/3" />
      <BaseSkeleton v-for="i in 3" :key="i" class="h-56 w-full rounded-[var(--radius-card)]!" />
    </div>

    <EmptyState
      v-else-if="loadError?.status === 404"
      title="Listing not found"
      message="It may have been deleted."
      action-label="Back to my listings"
      action-to="/dashboard/listings"
    />
    <ErrorState v-else-if="loadError" :message="loadError.message" @retry="load" />
    <EmptyState
      v-else-if="listing && !listing.isOwner"
      :icon="Lock"
      title="You can’t edit this listing"
      message="Only the seller who created a listing can change it."
      action-label="View listing"
      :action-to="`/listing/${listing.id}`"
    />

    <template v-else-if="listing">
      <DashHeader :eyebrow="isDraft ? 'Draft' : 'Edit listing'" :title="listing.title || 'Untitled draft'">
        <template #description>
          <span class="inline-flex flex-wrap items-center gap-2">
            <StatusPill :status="listing.status" />
            <RouterLink v-if="!isDraft" :to="`/listing/${listing.id}`" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
              View listing <ExternalLink class="size-3.5" aria-hidden="true" />
            </RouterLink>
          </span>
        </template>
      </DashHeader>

      <FormAlert v-if="lockReason" tone="info" title="Details are locked" class="mb-6">{{ lockReason }}</FormAlert>
      <FormAlert v-if="formError" class="mb-6">{{ formError }}</FormAlert>

      <form novalidate @submit.prevent="save(false)">
        <fieldset :disabled="!!lockReason" class="space-y-6">
          <legend class="sr-only">Listing details</legend>
          <section v-for="s in SECTIONS" :key="s.id" class="rounded-[var(--radius-card)] border border-line p-5 sm:p-7" :aria-labelledby="`edit-${s.id}`">
            <h2 :id="`edit-${s.id}`" class="mb-6 text-xl font-bold">{{ s.title }}</h2>
            <component :is="s.component" :form="form" :errors="errors" v-bind="s.id === 'pricing' ? { showDuration: isDraft || listing.type !== 'auction' } : {}" />
          </section>
        </fieldset>

        <div v-if="!lockReason" class="sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap justify-end gap-3 border-t border-line bg-bg/95 px-4 py-4 backdrop-blur pb-safe sm:mx-0 sm:rounded-b-[var(--radius-card)]">
          <BaseButton variant="ghost" to="/dashboard/listings">Cancel</BaseButton>
          <BaseButton v-if="isDraft" type="submit" variant="outline" :loading="saving === 'save'" :disabled="!!saving">Save draft</BaseButton>
          <BaseButton v-if="isDraft" :loading="saving === 'publish'" :disabled="!!saving" @click="save(true)">Publish listing</BaseButton>
          <BaseButton v-else type="submit" :loading="saving === 'save'" :disabled="!!saving">Save changes</BaseButton>
        </div>
      </form>

      <section class="mt-10 rounded-[var(--radius-card)] border border-danger/40 p-5 sm:p-7" aria-labelledby="danger-title">
        <h2 id="danger-title" class="text-xl font-bold text-danger-strong">Danger zone</h2>
        <p class="mt-2 text-sm text-muted">
          <template v-if="listing.status === 'sold'">Sold listings are kept for your order records and can’t be deleted.</template>
          <template v-else>Deleting removes the listing for good. Buyers with it saved will no longer see it.</template>
        </p>
        <BaseButton variant="danger" class="mt-4" :disabled="listing.status === 'sold' || !!saving" :loading="saving === 'delete'" @click="remove">Delete listing</BaseButton>
      </section>
    </template>
  </div>
</template>
