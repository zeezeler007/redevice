<script setup>
import { Star, MapPin } from 'lucide-vue-next'
import { formatDate, initials } from '@/utils/format'

defineProps({
  seller: { type: Object, required: true },
})
</script>

<template>
  <section class="card bg-bg p-5" aria-labelledby="seller-title">
    <p class="label-mono text-muted">( Seller )</p>
    <div class="mt-3 flex items-center gap-3">
      <span class="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-highlight font-bold text-highlight-fg">
        <img v-if="seller.avatarUrl" :src="seller.avatarUrl" alt="" class="size-full object-cover" />
        <template v-else>{{ initials(seller.name) }}</template>
      </span>
      <div class="min-w-0">
        <h2 id="seller-title" class="truncate font-semibold">{{ seller.name }}</h2>
        <p v-if="seller.location" class="flex items-center gap-1 text-sm text-muted">
          <MapPin class="size-3.5 shrink-0" aria-hidden="true" /> {{ seller.location }}
        </p>
      </div>
    </div>
    <dl class="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
      <div>
        <dt class="label-mono text-[10px] text-muted">Rating</dt>
        <dd class="mt-1 flex items-center justify-center gap-1 font-semibold">
          <template v-if="seller.rating">
            <Star class="size-4 fill-highlight text-highlight" aria-hidden="true" />{{ seller.rating.toFixed(1) }}
          </template>
          <template v-else>New</template>
        </dd>
      </div>
      <div>
        <dt class="label-mono text-[10px] text-muted">Sales</dt>
        <dd class="mt-1 font-semibold">{{ seller.salesCount }}</dd>
      </div>
      <div>
        <dt class="label-mono text-[10px] text-muted">Member since</dt>
        <dd class="mt-1 font-semibold">{{ formatDate(seller.memberSince, { month: 'short', year: 'numeric' }) }}</dd>
      </div>
    </dl>
  </section>
</template>
