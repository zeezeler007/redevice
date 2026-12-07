<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronRight, Heart, Pencil, SearchX, Gavel, MessageCircle } from 'lucide-vue-next'
import { listingService } from '@/services/listingService'
import { useRequest } from '@/composables/useRequest'
import { usePageMeta } from '@/composables/usePageMeta'
import { useToast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { useSaveListing } from '@/stores/listings'
import { useStartConversation } from '@/stores/messages'
import { brandBySlug } from '@/config/catalog'
import { GRADES } from '@/config/grades'
import { minNextBid } from '@/config/auctions'
import { formatMoney } from '@/utils/format'
import ListingGallery from '@/components/listing/ListingGallery.vue'
import SpecTable from '@/components/listing/SpecTable.vue'
import SellerCard from '@/components/listing/SellerCard.vue'
import EscrowExplainer from '@/components/listing/EscrowExplainer.vue'
import AuctionCountdown from '@/components/listing/AuctionCountdown.vue'
import ListingRow from '@/components/listing/ListingRow.vue'
import { metaLine, sizeLabel } from '@/components/listing/listingMeta'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import StatusPill from '@/components/ui/StatusPill.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const { toggle: toggleSave, isSaved } = useSaveListing()
const { start: startConversation, starting } = useStartConversation()

const { data: listing, loading, error, run } = useRequest((id) => listingService.get(id))
const similar = useRequest((id) => listingService.similar(id))

watch(
  () => route.params.id,
  (id) => {
    if (!id || route.name !== 'listing') return
    run(id)
    similar.run(id)
  },
  { immediate: true },
)

usePageMeta(
  () => listing.value?.title,
  () => listing.value && `${listing.value.title} — ${GRADES[listing.value.grade].label}, ${formatMoney(listing.value.price)}. ${metaLine(listing.value)}.`,
)

const brand = computed(() => listing.value && brandBySlug(listing.value.brand))
const isAuction = computed(() => listing.value?.type === 'auction' && listing.value.auction)
const isActive = computed(() => listing.value?.status === 'active')
const isOwner = computed(() => listing.value?.isOwner)
const saved = computed(() => listing.value && isSaved(listing.value))
const notFound = computed(() => error.value?.status === 404)

// ---- Bidding
const bidAmount = ref('')
const bidError = ref('')
const bidding = ref(false)
const bidInput = ref(null)
const minBid = computed(() => (isAuction.value ? minNextBid(listing.value.auction) : 0))
const isHighBidder = computed(() => isAuction.value && auth.user && listing.value.auction.highBidderId === auth.user.id)

watch(minBid, (min) => {
  bidAmount.value = min || ''
}, { immediate: true })

async function placeBid() {
  bidError.value = ''
  if (!auth.isAuthenticated) {
    toast.info('Sign in to bid', 'You’ll come straight back to this auction.')
    return router.push({ path: '/login', query: { redirect: route.fullPath } })
  }
  const amount = Math.round(Number(bidAmount.value))
  if (!(amount >= minBid.value)) {
    bidError.value = `Bid at least ${formatMoney(minBid.value)}.`
    return
  }
  bidding.value = true
  try {
    listing.value = await listingService.placeBid(listing.value.id, amount)
    toast.success('Bid placed', `You’re the highest bidder at ${formatMoney(amount)}.`)
  } catch (err) {
    if (err.fieldErrors?.amount) bidError.value = err.fieldErrors.amount
    else toast.error('Bid not placed', err.message)
    if (err.status === 409) run(listing.value.id)
  } finally {
    bidding.value = false
  }
}

async function focusBid() {
  bidInput.value?.$el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  await nextTick()
  bidInput.value?.$el?.querySelector('input')?.focus({ preventScroll: true })
}

// Room for the mobile sticky bar so it never covers the footer.
watchEffect(() => document.body.classList.toggle('has-sticky-bar', Boolean(listing.value)))
onBeforeUnmount(() => document.body.classList.remove('has-sticky-bar'))

const buyLink = computed(() => listing.value && `/checkout/${listing.value.id}`)
const editLink = computed(() => listing.value && `/dashboard/listings/${listing.value.id}/edit`)
const similarLink = computed(() => listing.value && { path: '/search', query: { brand: listing.value.brand, model: listing.value.model } })
</script>

<template>
  <div>
    <!-- Loading -->
    <div v-if="loading && !listing" class="container-page grid gap-10 py-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" aria-busy="true">
      <BaseSkeleton class="aspect-square w-full rounded-[var(--radius-card)]!" />
      <div class="space-y-5">
        <BaseSkeleton class="h-7 w-40 rounded-full!" />
        <BaseSkeleton class="h-14 w-4/5" />
        <BaseSkeleton class="h-10 w-48" />
        <BaseSkeleton class="h-13 w-full rounded-full!" />
        <BaseSkeleton class="h-40 w-full" />
      </div>
    </div>

    <!-- Not found / error -->
    <div v-else-if="error" class="container-page py-10">
      <EmptyState
        v-if="notFound"
        :icon="SearchX"
        title="This listing isn’t available"
        message="It may have been removed by the seller. Similar devices are probably still for sale."
        action-label="Browse devices"
        action-to="/search"
      />
      <ErrorState v-else :message="error.message" @retry="run(route.params.id)" />
    </div>

    <template v-else-if="listing">
      <div class="container-page py-6 lg:py-8">
        <nav aria-label="Breadcrumb" class="label-mono mb-5 text-muted">
          <ol class="flex flex-wrap items-center gap-1.5">
            <li><RouterLink to="/" class="hover:text-fg">Home</RouterLink></li>
            <li aria-hidden="true"><ChevronRight class="size-3.5" /></li>
            <li><RouterLink :to="`/search?brand=${listing.brand}`" class="hover:text-fg">{{ brand?.name || listing.brand }}</RouterLink></li>
            <li aria-hidden="true"><ChevronRight class="size-3.5" /></li>
            <li><RouterLink :to="similarLink" class="hover:text-fg">{{ listing.model }}</RouterLink></li>
          </ol>
        </nav>

        <div class="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-10">
          <!-- Gallery -->
          <div class="lg:col-start-1 lg:row-start-1">
            <ListingGallery :photos="listing.photos" :alt="listing.title" />
          </div>

          <!-- Buy box -->
          <div class="flex flex-col gap-5 lg:sticky lg:top-36 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
            <div class="flex flex-wrap items-center gap-2">
              <GradeBadge :grade="listing.grade" size="lg" show-name />
              <StatusPill v-if="isAuction && isActive" status="live" />
              <StatusPill v-if="!isActive" :status="listing.status" />
            </div>

            <div>
              <h1 class="display text-[clamp(2.5rem,5.5vw,4rem)]">{{ listing.model }}</h1>
              <p class="mt-2 text-lg text-muted">{{ sizeLabel(listing) }} · {{ listing.colour }}</p>
              <p class="label-mono mt-3 text-muted">{{ metaLine(listing) }}</p>
              <p class="mt-3 text-sm text-muted">
                <strong class="font-semibold text-fg">{{ GRADES[listing.grade].label }}:</strong> {{ GRADES[listing.grade].description }}
              </p>
            </div>

            <!-- Price / auction -->
            <div class="rounded-[var(--radius-card)] border border-line p-5">
              <template v-if="isAuction">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p class="label-mono text-muted">{{ listing.auction.bidCount ? 'Current bid' : 'Starting bid' }}</p>
                    <p class="mt-1 text-4xl font-bold tracking-tight">{{ formatMoney(listing.price) }}</p>
                    <p class="mt-1 text-sm text-muted">
                      {{ listing.auction.bidCount }} {{ listing.auction.bidCount === 1 ? 'bid' : 'bids' }}
                      <template v-if="isHighBidder"> · <strong class="text-success">You’re the highest bidder</strong></template>
                    </p>
                  </div>
                  <AuctionCountdown v-if="isActive" :ends-at="listing.auction.endsAt" size="lg" />
                </div>

                <form v-if="isActive && !isOwner" class="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start" novalidate @submit.prevent="placeBid">
                  <div class="flex-1">
                    <BaseInput
                      ref="bidInput"
                      v-model="bidAmount"
                      label="Your bid"
                      hide-label
                      type="number"
                      inputmode="numeric"
                      :min="minBid"
                      step="500"
                      mono
                      :helper="`Enter ${formatMoney(minBid)} or more`"
                      :error="bidError"
                    >
                      <template #prefix><span class="font-mono text-sm">₦</span></template>
                    </BaseInput>
                  </div>
                  <BaseButton type="submit" size="lg" :loading="bidding" class="sm:h-12">
                    <Gavel class="size-4" aria-hidden="true" /> Place bid
                  </BaseButton>
                </form>
                <p v-else-if="!isActive" class="mt-4 text-sm text-muted">This auction has ended.</p>
              </template>

              <template v-else>
                <p class="label-mono text-muted">Price</p>
                <p class="mt-1 text-4xl font-bold tracking-tight">{{ formatMoney(listing.price) }}</p>
                <p class="mt-1 text-sm text-muted">Plus buyer protection and delivery, shown at checkout.</p>
              </template>

              <div class="mt-5 flex flex-wrap gap-3">
                <template v-if="isOwner">
                  <BaseButton :to="editLink" size="lg" class="flex-1"><Pencil class="size-4" aria-hidden="true" /> Edit listing</BaseButton>
                  <BaseButton to="/dashboard/listings" size="lg" variant="outline">My listings</BaseButton>
                </template>
                <template v-else>
                  <BaseButton v-if="!isAuction && isActive" :to="buyLink" size="lg" class="flex-1">Buy now</BaseButton>
                  <BaseButton v-if="!isActive" :to="similarLink" size="lg" variant="inverse" class="flex-1">Find similar devices</BaseButton>
                  <BaseButton
                    variant="outline"
                    size="lg"
                    :aria-pressed="saved"
                    :class="isAuction && isActive ? 'flex-1' : ''"
                    @click="toggleSave(listing)"
                  >
                    <Heart :class="['size-4', saved && 'fill-danger text-danger']" aria-hidden="true" />
                    {{ saved ? 'Saved' : 'Save' }}
                  </BaseButton>
                  <BaseButton v-if="isActive" variant="ghost" size="lg" block :loading="starting" @click="startConversation({ listingId: listing.id })">
                    <MessageCircle class="size-4" aria-hidden="true" /> Ask the seller a question
                  </BaseButton>
                </template>
              </div>
            </div>

            <EscrowExplainer />
            <SellerCard v-if="listing.seller" :seller="listing.seller" />
          </div>

          <!-- Details -->
          <div class="flex flex-col gap-10 lg:col-start-1 lg:row-start-2">
            <section aria-labelledby="specs-title">
              <h2 id="specs-title" class="display mb-4 text-3xl">Specs</h2>
              <SpecTable :listing="listing" />
            </section>
            <section aria-labelledby="desc-title">
              <h2 id="desc-title" class="display mb-4 text-3xl">Description</h2>
              <p class="max-w-prose whitespace-pre-line text-[17px] leading-relaxed">{{ listing.description }}</p>
            </section>
          </div>
        </div>
      </div>

      <section v-if="similar.loading.value || similar.data.value?.length" class="container-page mt-16" aria-labelledby="similar-title">
        <SectionHeading id="similar-title" eyebrow="You might also like" title="Similar devices" link-label="See more" :link-to="similarLink" />
        <div class="mt-8">
          <ListingRow :listings="similar.data.value || []" :loading="similar.loading.value" label="Similar devices" />
        </div>
      </section>

      <!-- Mobile sticky bar -->
      <div class="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 px-4 pt-3 backdrop-blur pb-safe lg:hidden">
        <div class="flex items-center gap-3">
          <div class="min-w-0 flex-1">
            <p class="label-mono truncate text-[10px] text-muted">
              {{ isAuction ? (listing.auction.bidCount ? 'Current bid' : 'Starting bid') : listing.model }}
            </p>
            <p class="text-xl font-bold tracking-tight">{{ formatMoney(listing.price) }}</p>
          </div>
          <BaseButton v-if="isOwner" :to="editLink">Edit listing</BaseButton>
          <BaseButton v-else-if="!isActive" :to="similarLink" variant="inverse">Find similar</BaseButton>
          <BaseButton v-else-if="isAuction" @click="focusBid"><Gavel class="size-4" aria-hidden="true" /> Place bid</BaseButton>
          <BaseButton v-else :to="buyLink">Buy now</BaseButton>
        </div>
      </div>
    </template>
  </div>
</template>
