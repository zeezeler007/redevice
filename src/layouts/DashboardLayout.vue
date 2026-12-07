<script setup>
import AppHeader from '@/components/layout/AppHeader.vue'
import DashboardSidebar from '@/components/layout/DashboardSidebar.vue'
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <AppHeader :show-categories="false" />
    <div class="container-page grid flex-1 grid-cols-[minmax(0,1fr)] gap-6 pb-16 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-10 lg:pt-10">
      <DashboardSidebar />
      <main id="main" class="min-w-0">
        <slot />
      </main>
    </div>
  </div>
</template>
