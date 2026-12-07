<script setup>
import { Mail } from 'lucide-vue-next'
import LegalDocument from '@/components/legal/LegalDocument.vue'

const COPYRIGHT_EMAIL = 'copyright@redevice.example'

const sections = [
  { id: 'policy', title: 'Our intellectual property policy' },
  { id: 'what-we-remove', title: 'What we remove', points: ['Photos copied from another seller or website', 'Use of trademarks that implies endorsement', 'Counterfeit devices and accessories'] },
  { id: 'takedown', title: 'Submitting a takedown request' },
  { id: 'counter-notice', title: 'Counter-notices' },
  { id: 'repeat', title: 'Repeat infringers' },
  { id: 'contact', title: 'Contact' },
]

// The structure of a valid notice; wording to be confirmed by legal.
const STEPS = [
  'Identify the copyrighted work or trademark you own.',
  'Link to each ReDevice listing you believe infringes it.',
  'Give your name, address, phone number and email.',
  'Include a statement that you believe in good faith the use isn’t authorised.',
  'Confirm the information is accurate and that you are the owner or authorised to act for them.',
  'Sign the notice (a typed full name is fine).',
]
</script>

<template>
  <LegalDocument :sections="sections">
    <template #takedown>
      <ol class="mt-5 space-y-3">
        <li v-for="(step, i) in STEPS" :key="i" class="flex gap-4 rounded-2xl border border-line p-4">
          <span class="display text-3xl leading-none text-brand" aria-hidden="true">0{{ i + 1 }}</span>
          <span><span class="sr-only">Step {{ i + 1 }}: </span>{{ step }}</span>
        </li>
      </ol>
      <p class="mt-5 flex flex-wrap items-center gap-2">
        <Mail class="size-4 text-muted" aria-hidden="true" /> Send notices to
        <a :href="`mailto:${COPYRIGHT_EMAIL}`" class="font-semibold text-brand hover:underline">{{ COPYRIGHT_EMAIL }}</a>
      </p>
    </template>
  </LegalDocument>
</template>
