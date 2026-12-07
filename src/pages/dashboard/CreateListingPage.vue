<script setup>
import { computed, nextTick, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, Save } from 'lucide-vue-next'
import { listingService } from '@/services/listingService'
import { useToast } from '@/composables/useToast'
import { BRANDS, deviceTypeOf, modelsFor } from '@/config/catalog'
import { GRADE_ORDER } from '@/config/grades'
import { formatMoney } from '@/utils/format'
import { STEPS, FIELD_STEP, emptyForm, validators, validateAll, uploadNewPhotos, toPayload, previewListing } from '@/components/listing-form/listingForm'
import DeviceSection from '@/components/listing-form/DeviceSection.vue'
import ConditionSection from '@/components/listing-form/ConditionSection.vue'
import PhotosSection from '@/components/listing-form/PhotosSection.vue'
import PricingSection from '@/components/listing-form/PricingSection.vue'
import ListingCard from '@/components/listing/ListingCard.vue'
import SpecTable from '@/components/listing/SpecTable.vue'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import Stepper from '@/components/ui/Stepper.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()

// Prefill from the price guide ("List it now").
const prefill = {}
if (BRANDS.some((b) => b.slug === route.query.brand)) prefill.brand = route.query.brand
if (prefill.brand && modelsFor(prefill.brand).includes(route.query.model)) {
  prefill.model = route.query.model
  prefill.deviceType = deviceTypeOf(prefill.brand, prefill.model)
}
if (GRADE_ORDER.includes(route.query.grade)) prefill.grade = route.query.grade

const form = reactive(emptyForm(prefill))
const errors = ref({})
const formError = ref('')
const step = ref(0)
const draftId = ref(null)
const saving = ref(null) // 'draft' | 'publish'
const top = ref(null)

const stepValidators = [validators.device, validators.condition, validators.photos, validators.pricing]

async function goTo(index) {
  step.value = index
  await nextTick()
  top.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  top.value?.querySelector('h2')?.focus({ preventScroll: true })
}

async function focusError() {
  await nextTick()
  document.querySelector('[aria-invalid="true"]')?.focus()
}

function next() {
  formError.value = ''
  errors.value = stepValidators[step.value](form)
  if (Object.keys(errors.value).length) return focusError()
  goTo(step.value + 1)
}

function back() {
  errors.value = {}
  goTo(step.value - 1)
}

function handleServerError(err) {
  const fieldErrors = err.fieldErrors || {}
  if (Object.keys(fieldErrors).length) {
    errors.value = fieldErrors
    const first = Math.min(...Object.keys(fieldErrors).map((k) => FIELD_STEP[k] ?? 4))
    if (first < 4) goTo(first).then(focusError)
  } else {
    formError.value = err.message
  }
}

async function saveDraft() {
  formError.value = ''
  if (!form.brand) {
    errors.value = { brand: 'Choose at least a brand before saving a draft.' }
    if (step.value !== 0) await goTo(0)
    return focusError()
  }
  saving.value = 'draft'
  try {
    await uploadNewPhotos(form)
    const payload = { ...toPayload(form), status: 'draft' }
    const saved = draftId.value ? await listingService.update(draftId.value, payload) : await listingService.create(payload)
    draftId.value = saved.id
    toast.success('Draft saved', 'Finish it any time from My listings.', { action: { label: 'My listings', to: '/dashboard/listings?tab=drafts' } })
  } catch (err) {
    handleServerError(err)
  } finally {
    saving.value = null
  }
}

async function publish() {
  formError.value = ''
  errors.value = validateAll(form)
  if (Object.keys(errors.value).length) {
    const first = Math.min(...Object.keys(errors.value).map((k) => FIELD_STEP[k] ?? 0))
    await goTo(first)
    return focusError()
  }
  saving.value = 'publish'
  try {
    await uploadNewPhotos(form)
    const payload = { ...toPayload(form), status: 'active' }
    const listing = draftId.value ? await listingService.update(draftId.value, payload) : await listingService.create(payload)
    toast.success('Listing published', 'It’s live and buyers can see it now.', { action: { label: 'View listing', to: `/listing/${listing.id}` } })
    router.push('/dashboard/listings')
  } catch (err) {
    handleServerError(err)
  } finally {
    saving.value = null
  }
}

const preview = computed(() => previewListing(form))
const SECTIONS = [DeviceSection, ConditionSection, PhotosSection, PricingSection]
const titles = ['What are you selling?', 'What condition is it in?', 'Add photos', 'Set your price', 'Review and publish']
</script>

<template>
  <div>
    <DashHeader eyebrow="Sell a device" title="Create listing">
      <template #actions>
        <BaseButton variant="outline" :loading="saving === 'draft'" :disabled="!!saving" @click="saveDraft">
          <Save class="size-4" aria-hidden="true" /> Save as draft
        </BaseButton>
      </template>
    </DashHeader>

    <Stepper :steps="STEPS" :current="step" @select="goTo" />

    <div ref="top" class="scroll-mt-28 pt-8">
      <h2 class="mb-6 text-2xl font-bold focus:outline-none" tabindex="-1">{{ titles[step] }}</h2>
      <FormAlert v-if="formError" class="mb-6">{{ formError }}</FormAlert>

      <form novalidate @submit.prevent="step < 4 ? next() : publish()">
        <component :is="SECTIONS[step]" v-if="step < 4" :form="form" :errors="errors" />

        <!-- Review -->
        <div v-else class="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div>
            <p class="label-mono mb-3 text-muted">( Card preview )</p>
            <div inert><ListingCard :listing="preview" /></div>
          </div>
          <div class="space-y-6">
            <div class="flex flex-wrap items-baseline justify-between gap-3">
              <h3 class="display text-4xl">{{ form.model }}</h3>
              <p class="text-2xl font-bold">{{ formatMoney(preview.price) }}<span v-if="form.type === 'auction'" class="text-base font-normal text-muted"> starting bid · {{ form.durationDays }} days</span></p>
            </div>
            <SpecTable :listing="preview" />
            <div>
              <p class="label-mono mb-2 text-muted">( Description )</p>
              <p class="whitespace-pre-line">{{ form.description }}</p>
            </div>
            <p class="text-sm text-muted">
              By publishing you confirm the details are accurate and the device isn’t stolen or financed. See the
              <RouterLink to="/terms" class="text-brand hover:underline">Terms</RouterLink>.
            </p>
          </div>
        </div>

        <div class="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
          <BaseButton v-if="step > 0" variant="ghost" @click="back"><ArrowLeft class="size-4" aria-hidden="true" /> Back</BaseButton>
          <span v-else />
          <BaseButton v-if="step < 4" type="submit" size="lg">Continue <ArrowRight class="size-4" aria-hidden="true" /></BaseButton>
          <BaseButton v-else type="submit" size="lg" :loading="saving === 'publish'" :disabled="!!saving">Publish listing</BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
