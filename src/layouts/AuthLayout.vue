<script setup>
import { ArrowLeft } from 'lucide-vue-next'
import AppLogo from '@/components/layout/AppLogo.vue'
import ThemeToggle from '@/components/layout/ThemeToggle.vue'
import TrustStrip from '@/components/listing/TrustStrip.vue'
</script>

<template>
  <div class="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <!-- Brand panel (desktop) -->
    <aside class="relative hidden flex-col justify-between overflow-hidden bg-brand p-12 text-brand-fg lg:flex xl:p-16">
      <AppLogo inverse />
      <div>
        <p class="label-mono text-white/70">( Used · Damaged · For parts )</p>
        <h2 class="display mt-5 text-[clamp(4rem,7.2vw,8rem)]">
          Buy. Sell.<br />No <span class="text-highlight">surprises.</span>
        </h2>
      </div>
      <TrustStrip variant="inverse" class="max-w-md" />
      <span
        class="display pointer-events-none absolute -bottom-[0.18em] -right-[0.06em] select-none text-[22rem] leading-none text-white/[0.06]"
        aria-hidden="true"
      >R</span>
    </aside>

    <!-- Form side -->
    <div class="flex min-h-dvh flex-col">
      <div class="flex h-16 items-center justify-between px-4 sm:px-8">
        <div class="lg:hidden"><AppLogo /></div>
        <RouterLink to="/" class="hidden items-center gap-2 text-sm font-medium text-muted hover:text-fg lg:inline-flex">
          <ArrowLeft class="size-4" aria-hidden="true" /> Back to ReDevice
        </RouterLink>
        <ThemeToggle />
      </div>
      <main id="main" class="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center sm:px-8">
        <div class="card w-full max-w-md bg-bg p-6 sm:p-8">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>
