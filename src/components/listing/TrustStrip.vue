<script setup>
import { ShieldCheck, Lock, BadgeCheck, CreditCard } from 'lucide-vue-next'

defineProps({
  variant: { type: String, default: 'row' }, // row | stack | inverse
})

const items = [
  { icon: ShieldCheck, title: 'Every IMEI checked', text: 'Blacklisted and stolen phones are blocked.' },
  { icon: Lock, title: 'Payment held in escrow until you accept', text: 'The seller is paid only after you approve.' },
  { icon: BadgeCheck, title: 'Honest grading', text: 'Clear A–D and For parts grades, faults listed.' },
  { icon: CreditCard, title: 'Payments by Paystack', text: 'Card, bank transfer and USSD.' },
]
</script>

<template>
  <ul
    :class="[
      variant === 'row' && 'grid gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4',
      variant === 'stack' && 'flex flex-col gap-5',
      variant === 'inverse' && 'flex flex-col gap-5 text-white',
    ]"
  >
    <li
      v-for="item in items"
      :key="item.title"
      :class="['flex items-start gap-3', variant === 'row' && 'bg-bg p-5']"
    >
      <span
        :class="[
          'flex size-10 shrink-0 items-center justify-center rounded-full',
          variant === 'inverse' ? 'bg-white/10 text-highlight' : 'bg-brand-soft text-brand',
        ]"
      >
        <component :is="item.icon" class="size-5" aria-hidden="true" />
      </span>
      <div>
        <p class="font-semibold leading-snug">{{ item.title }}</p>
        <p :class="['mt-0.5 text-sm', variant === 'inverse' ? 'text-white/65' : 'text-muted']">{{ item.text }}</p>
      </div>
    </li>
  </ul>
</template>
