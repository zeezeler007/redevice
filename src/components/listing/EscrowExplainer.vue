<script setup>
import { Lock } from 'lucide-vue-next'
import { INSPECTION_WINDOW } from '@/config/fees'

const steps = [
  'You pay through Paystack. ReDevice holds the money.',
  'The seller ships. You inspect the device when it arrives.',
  `Accept within ${INSPECTION_WINDOW} of delivery and the seller is paid, or open a dispute.`,
]
</script>

<template>
  <aside class="rounded-[var(--radius-card)] border border-brand/20 bg-brand-soft p-5" aria-labelledby="escrow-title">
    <h2 id="escrow-title" class="flex items-center gap-2 font-semibold">
      <Lock class="size-4 text-brand" aria-hidden="true" /> Your payment is held in escrow
    </h2>
    <ol class="mt-3 space-y-2 text-sm">
      <li v-for="(step, i) in steps" :key="i" class="flex gap-3">
        <span class="label-mono mt-0.5 shrink-0 text-brand">0{{ i + 1 }}</span>
        <span>{{ step }}</span>
      </li>
    </ol>
    <p class="mt-3 text-sm text-muted">
      <RouterLink to="/returns" class="font-semibold text-brand hover:underline">Returns policy</RouterLink>
      ·
      <RouterLink to="/fees" class="font-semibold text-brand hover:underline">Fees</RouterLink>
    </p>
  </aside>
</template>
