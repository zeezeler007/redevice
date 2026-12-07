<script setup>
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'
</script>

<template>
  <div class="flex flex-col gap-3" aria-hidden="true">
    <BaseSkeleton class="aspect-square w-full rounded-[var(--radius-card)]!" />
    <div class="flex flex-col gap-2 px-0.5">
      <BaseSkeleton variant="line" />
      <BaseSkeleton class="h-5 w-24 rounded-full" />
      <BaseSkeleton class="h-3 w-4/5 rounded-full" />
    </div>
  </div>
</template>
