<script setup>
import { CalendarClock, BadgeCheck, Truck } from 'lucide-vue-next'
import { INSPECTION_WINDOW } from '@/config/fees'
import LegalDocument from '@/components/legal/LegalDocument.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const SUMMARY = [
  { icon: CalendarClock, label: 'Return window', value: `${INSPECTION_WINDOW} after delivery`, note: 'Open a dispute before you accept the device.' },
  { icon: BadgeCheck, label: 'Condition', value: 'Not as described', note: 'Worse grade, unlisted faults, wrong item or not received.' },
  { icon: Truck, label: 'Return shipping', value: 'Seller pays if at fault', note: 'Change-of-mind returns are up to the seller.' },
]

const sections = [
  { id: 'overview', title: 'Overview' },
  { id: 'eligible', title: 'When you can get a refund', points: ['Device not as described', 'Damaged in transit', 'Wrong item sent', 'Item not received'] },
  { id: 'not-covered', title: 'What isn’t covered', points: ['Faults listed on a Grade D or For parts listing', 'Change of mind', 'Damage after delivery'] },
  { id: 'how-to', title: 'How to request a return' },
  { id: 'shipping', title: 'Return shipping' },
  { id: 'refund-timing', title: 'When you’ll be refunded' },
  { id: 'partial', title: 'Partial refunds' },
  { id: 'contact', title: 'Contact us' },
]
</script>

<template>
  <LegalDocument :sections="sections">
    <template #before>
      <section class="rounded-[var(--radius-card)] bg-surface p-5 sm:p-7" aria-labelledby="returns-summary">
        <h2 id="returns-summary" class="text-lg font-bold" data-toc-label="Summary">At a glance</h2>
        <dl class="mt-5 grid gap-5 sm:grid-cols-3">
          <div v-for="item in SUMMARY" :key="item.label">
            <component :is="item.icon" class="size-6 text-brand" aria-hidden="true" />
            <dt class="label-mono mt-3 text-muted">{{ item.label }}</dt>
            <dd class="mt-1">
              <span class="block text-lg font-bold">{{ item.value }}</span>
              <span class="block text-sm text-muted">{{ item.note }}</span>
            </dd>
          </div>
        </dl>
        <div class="mt-6 flex flex-wrap gap-3">
          <BaseButton to="/dashboard/orders" size="sm">Open a dispute from your orders</BaseButton>
          <BaseButton to="/support" variant="outline" size="sm">Contact support</BaseButton>
        </div>
      </section>
    </template>
  </LegalDocument>
</template>
