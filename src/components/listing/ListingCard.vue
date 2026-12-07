<script setup>
import { computed } from 'vue'
import { Heart } from 'lucide-vue-next'
import { formatMoney } from '@/utils/format'
import { useSaveListing } from '@/stores/listings'
import GradeBadge from '@/components/ui/GradeBadge.vue'
import AuctionCountdown from './AuctionCountdown.vue'
import { coverPhoto, metaLine, sizeLabel } from './listingMeta'

const props = defineProps({
  listing: { type: Object, required: true },
  eager: Boolean, // above-the-fold images
})

const { toggle, isSaved } = useSaveListing()
const saved = computed(() => isSaved(props.listing))
const isAuction = computed(() => props.listing.type === 'auction' && props.listing.auction)
const showFaults = computed(() => props.listing.faults?.length > 0)
const visibleFaults = computed(() => props.listing.faults.slice(0, 2))
const statusLabel = { sold: 'Sold', ended: 'Auction ended', paused: 'Paused', draft: 'Draft' }
</script>

<template>
  <article class="group relative flex flex-col transition-transform duration-300 ease-out hover:-translate-y-1">
    <RouterLink
      :to="`/listing/${listing.id}`"
      class="flex flex-1 flex-col gap-3 rounded-[var(--radius-card)] focus-visible:outline-offset-4"
    >
      <div class="relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface">
        <img
          :src="coverPhoto(listing)"
          :alt="listing.title"
          :loading="eager ? 'eager' : 'lazy'"
          decoding="async"
          width="400"
          height="400"
          class="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div class="absolute left-2.5 top-2.5 sm:left-3 sm:top-3">
          <GradeBadge :grade="listing.grade" size="sm" :tooltip="false" />
        </div>
        <div v-if="isAuction && listing.status === 'active'" class="absolute bottom-2.5 left-2.5 sm:bottom-3 sm:left-3">
          <AuctionCountdown :ends-at="listing.auction.endsAt" />
        </div>
        <div v-if="statusLabel[listing.status]" class="absolute inset-x-0 bottom-0 bg-inverse/85 py-1.5 text-center">
          <span class="label-mono text-inverse-fg">{{ statusLabel[listing.status] }}</span>
        </div>
      </div>

      <div class="flex flex-col gap-1 px-0.5">
        <h3 class="line-clamp-2 text-[15px] font-semibold leading-snug">
          {{ listing.model }}
          <span class="font-normal text-muted">{{ sizeLabel(listing) }} · {{ listing.colour }}</span>
        </h3>
        <p v-if="isAuction" class="text-xs text-muted">
          {{ listing.auction.bidCount ? 'Current bid' : 'Starting bid' }} · {{ listing.auction.bidCount }}
          {{ listing.auction.bidCount === 1 ? 'bid' : 'bids' }}
        </p>
        <p class="text-lg font-bold tracking-tight">{{ formatMoney(listing.price) }}</p>
        <p class="label-mono line-clamp-2 text-[10px] leading-relaxed text-muted">{{ metaLine(listing) }}</p>
        <ul v-if="showFaults" class="mt-1 flex flex-wrap gap-1" aria-label="Faults">
          <li
            v-for="fault in visibleFaults"
            :key="fault"
            class="rounded-full bg-danger/10 px-2 py-0.5 text-xs font-medium text-danger-strong"
          >
            {{ fault }}
          </li>
          <li v-if="listing.faults.length > 2" class="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">
            +{{ listing.faults.length - 2 }} more
          </li>
        </ul>
      </div>
    </RouterLink>

    <button
      v-if="!listing.isOwner"
      type="button"
      :aria-pressed="saved"
      :aria-label="saved ? `Remove ${listing.title} from saved` : `Save ${listing.title}`"
      class="absolute right-2.5 top-2.5 z-10 flex size-9 items-center justify-center rounded-full bg-bg/90 text-fg backdrop-blur transition hover:scale-110 sm:right-3 sm:top-3"
      @click="toggle(listing)"
    >
      <Heart :class="['size-[18px] transition', saved && 'fill-danger text-danger']" aria-hidden="true" />
    </button>
  </article>
</template>
