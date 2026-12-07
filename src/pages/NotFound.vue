<script setup>
import { Search } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import GradeBadge from '@/components/ui/GradeBadge.vue'
</script>

<template>
  <section class="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
    <GradeBadge grade="PARTS" size="lg" :tooltip="false" />
    <h1 class="display mt-6 text-[clamp(7rem,30vw,20rem)] leading-[0.8]">404</h1>
    <p class="display mt-4 text-3xl sm:text-4xl">This page got lost in the post.</p>
    <p class="mt-4 max-w-md text-muted">The link may be broken, or the listing may have sold and been removed.</p>
    <div class="mt-8 flex flex-wrap justify-center gap-3">
      <BaseButton to="/">Back to home</BaseButton>
      <BaseButton to="/search" variant="outline"><Search class="size-4" aria-hidden="true" /> Browse devices</BaseButton>
    </div>
  </section>
</template>
