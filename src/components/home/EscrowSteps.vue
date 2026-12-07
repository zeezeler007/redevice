<script setup>
import { INSPECTION_WINDOW } from '@/config/fees'
import SectionHeading from '@/components/ui/SectionHeading.vue'

const steps = [
  { title: 'You pay — money is held', text: 'Pay with card, transfer or USSD through Paystack. ReDevice holds the money; the seller can’t touch it yet.' },
  { title: 'Seller ships, you inspect', text: `The seller ships with tracking. When it arrives you have ${INSPECTION_WINDOW} to check it matches the listing.` },
  { title: 'You accept — seller gets paid', text: 'Happy? Tap accept and the seller is paid. Not as described? Open a dispute and we step in.' },
]
</script>

<template>
  <section class="border-y border-line bg-surface py-16 sm:py-20" aria-labelledby="escrow-steps-title">
    <div class="container-page">
      <SectionHeading id="escrow-steps-title" eyebrow="Buyer protection" title="How escrow works" link-label="Fees & payouts" link-to="/fees" />
      <ol class="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
        <li v-for="(step, i) in steps" :key="step.title" class="border-t-2 border-fg pt-5">
          <span class="display block text-[clamp(5.5rem,11vw,9rem)] leading-[0.8] text-brand" aria-hidden="true">0{{ i + 1 }}</span>
          <h3 class="mt-4 text-xl font-bold">
            <span class="sr-only">Step {{ i + 1 }}: </span>{{ step.title }}
          </h3>
          <p class="mt-2 text-muted">{{ step.text }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>
