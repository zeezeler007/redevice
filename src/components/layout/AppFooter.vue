<script setup>
import { RotateCcw, ShieldCheck } from 'lucide-vue-next'
import { FOOTER_COLUMNS, LEGAL_LINKS, SOCIAL_LINKS } from '@/config/navigation'
import { IS_DEV } from '@/config/env'
import { clearAppStorage } from '@/utils/storage'
import { useConfirm } from '@/composables/useConfirm'
import AppLogo from './AppLogo.vue'

const confirm = useConfirm()

async function resetDemo() {
  const ok = await confirm({
    title: 'Reset demo data?',
    message: 'This clears listings, orders and accounts created in this browser and restores the seed data.',
    confirmText: 'Reset',
    danger: true,
  })
  if (!ok) return
  clearAppStorage({ keep: ['theme'] })
  window.location.assign('/')
}
</script>

<template>
  <footer class="mt-24 overflow-hidden border-t border-line bg-surface">
    <div class="container-page pt-14">
      <div class="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
        <div class="max-w-sm">
          <AppLogo />
          <p class="mt-4 text-muted">
            The marketplace for used, damaged and for-parts phones. Every IMEI checked, every device honestly graded.
          </p>
          <p class="label-mono mt-5 inline-flex items-center gap-2 text-fg">
            <ShieldCheck class="size-4 text-success" aria-hidden="true" />
            Payments and escrow handled by Paystack
          </p>
        </div>

        <div class="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <nav v-for="col in FOOTER_COLUMNS" :key="col.title" :aria-label="col.title">
            <h2 class="label-mono text-muted">{{ col.title }}</h2>
            <ul class="mt-4 space-y-2.5">
              <li v-for="link in col.links" :key="link.label">
                <RouterLink :to="link.to" class="text-sm hover:text-brand">{{ link.label }}</RouterLink>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <div class="mt-12 flex flex-col gap-6 border-t border-line pt-6 lg:flex-row lg:items-center lg:justify-between">
        <ul class="flex flex-wrap gap-x-5 gap-y-2" aria-label="Social media">
          <li v-for="s in SOCIAL_LINKS" :key="s.label">
            <a :href="s.href" target="_blank" rel="noopener noreferrer" class="label-mono hover:text-brand">{{ s.label }} ↗</a>
          </li>
        </ul>
        <nav aria-label="Legal">
          <ul class="flex flex-wrap gap-x-5 gap-y-2">
            <li v-for="link in LEGAL_LINKS" :key="link.label">
              <RouterLink :to="link.to" class="text-sm text-muted hover:text-fg">{{ link.label }}</RouterLink>
            </li>
          </ul>
        </nav>
      </div>

      <div class="mt-6 flex flex-col gap-3 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>© 2026 ReDevice LLC</p>
        <button
          v-if="IS_DEV"
          type="button"
          class="label-mono inline-flex items-center gap-1.5 self-start rounded-full border border-dashed border-muted/50 px-3 py-1.5 hover:border-fg hover:text-fg"
          @click="resetDemo"
        >
          <RotateCcw class="size-3.5" aria-hidden="true" /> Reset demo data
        </button>
      </div>
    </div>

    <p
      class="display mt-8 select-none whitespace-nowrap text-center text-[26vw] leading-[0.78] text-fg"
      style="margin-bottom: -0.09em"
      aria-hidden="true"
    >
      ReDevice
    </p>
  </footer>
</template>
