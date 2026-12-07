<script setup>
import { listingService } from '@/services/listingService'
import { useRequest } from '@/composables/useRequest'
import SectionHeading from '@/components/ui/SectionHeading.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import ListingRow from '@/components/listing/ListingRow.vue'

const { data, loading, error, run } = useRequest(
  () => listingService.list({ type: 'auction', sort: 'ending_soon', pageSize: 12 }).then((r) => r.items),
  { immediate: true },
)
</script>

<template>
  <!-- Hidden entirely when there are no live auctions. -->
  <section v-if="loading || error || data?.length" class="container-page" aria-labelledby="auctions-title">
    <SectionHeading id="auctions-title" eyebrow="Ending soon" title="Live auctions" link-label="All auctions" link-to="/search?type=auction&sort=ending_soon" />
    <div class="mt-8">
      <ErrorState v-if="error" compact @retry="run" />
      <ListingRow v-else :listings="data || []" :loading="loading" label="Live auctions" />
    </div>
  </section>
</template>
