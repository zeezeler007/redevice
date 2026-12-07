<script setup>
import LegalDocument from '@/components/legal/LegalDocument.vue'

const sections = [
  { id: 'who-we-are', title: 'Who we are' },
  { id: 'data-we-collect', title: 'Information we collect', points: ['Account details', 'Listing and order information', 'Device information and IMEI numbers', 'Usage and device data'] },
  { id: 'how-we-use', title: 'How we use your information' },
  { id: 'payments', title: 'Payments and Paystack' },
  { id: 'sharing', title: 'Who we share it with', points: ['Other users (buyers and sellers)', 'Payment and delivery partners', 'IMEI check providers', 'Authorities, where required by law'] },
  { id: 'retention', title: 'How long we keep it' },
  { id: 'your-rights', title: 'Your rights' },
  { id: 'cookies', title: 'Cookies and local storage' },
  { id: 'security', title: 'Security' },
  { id: 'children', title: 'Children' },
  { id: 'changes', title: 'Changes to this policy' },
  { id: 'contact', title: 'Contact us' },
]
</script>

<template>
  <LegalDocument :sections="sections" />
</template>
