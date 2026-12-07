<script setup>
import LegalDocument from '@/components/legal/LegalDocument.vue'

const sections = [
  { id: 'introduction', title: 'Introduction and acceptance' },
  { id: 'accounts', title: 'Eligibility and accounts', points: ['Who can use ReDevice', 'Account security', 'Verification'] },
  { id: 'buying', title: 'Buying on ReDevice', points: ['Buy-now purchases', 'Auctions and bids', 'Inspecting and accepting a device'] },
  { id: 'selling', title: 'Selling on ReDevice', points: ['Listing requirements', 'Accurate grading and fault disclosure', 'Shipping obligations'] },
  { id: 'imei', title: 'IMEI checks' },
  { id: 'escrow', title: 'Escrow and payments', points: ['How funds are held', 'Release of funds', 'Automatic release after the inspection period'] },
  { id: 'fees', title: 'Fees' },
  { id: 'disputes', title: 'Disputes and returns' },
  {
    id: 'prohibited-items',
    title: 'Prohibited items',
    points: ['Stolen, lost or blacklisted devices', 'Devices under outstanding finance', 'Counterfeit or replica devices', 'Devices containing someone else’s personal data'],
  },
  { id: 'suspension', title: 'Suspension and termination' },
  { id: 'liability', title: 'Limitation of liability' },
  { id: 'changes', title: 'Changes to these terms' },
  { id: 'law', title: 'Governing law' },
  { id: 'contact', title: 'Contact us' },
]
</script>

<template>
  <LegalDocument :sections="sections" />
</template>
