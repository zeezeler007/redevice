<script setup>
import { onMounted, ref } from 'vue'
import { listingService } from '@/services/listingService'
import TrustStrip from '@/components/listing/TrustStrip.vue'
import HomeHero from '@/components/home/HomeHero.vue'
import BrandTiles from '@/components/home/BrandTiles.vue'
import FeaturedListings from '@/components/home/FeaturedListings.vue'
import GradeGuide from '@/components/home/GradeGuide.vue'
import EscrowSteps from '@/components/home/EscrowSteps.vue'
import LiveAuctions from '@/components/home/LiveAuctions.vue'
import PartsSection from '@/components/home/PartsSection.vue'
import WorthWidget from '@/components/home/WorthWidget.vue'
import FaqPreview from '@/components/home/FaqPreview.vue'

// Hero collage: the priciest Grade A, a Grade B and a For-parts phone.
const heroListings = ref([])
const heroLoading = ref(true)

onMounted(async () => {
  const pick = (params) => listingService.list({ ...params, pageSize: 1 }).then((r) => r.items[0]).catch(() => null)
  const results = await Promise.all([
    pick({ grade: 'A', type: 'buy_now', sort: 'price_desc' }),
    pick({ grade: 'B', type: 'buy_now', sort: 'newest' }),
    pick({ grade: 'PARTS', sort: 'newest' }),
  ])
  heroListings.value = results
  heroLoading.value = false
})
</script>

<template>
  <div class="flex flex-col gap-16 sm:gap-24">
    <div>
      <HomeHero :listings="heroListings" :loading="heroLoading" />
      <div class="container-page"><TrustStrip /></div>
    </div>
    <BrandTiles v-reveal />
    <FeaturedListings v-reveal />
    <GradeGuide v-reveal />
    <EscrowSteps v-reveal />
    <LiveAuctions v-reveal />
    <PartsSection v-reveal />
    <WorthWidget v-reveal />
    <FaqPreview v-reveal />
  </div>
</template>
