<script setup>
import { Camera } from 'lucide-vue-next'
import PhotoUploader from '@/components/ui/PhotoUploader.vue'

defineProps({
  form: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
})

const TIPS = [
  'Front with the screen on, so buyers can see it lights up',
  'The back and all four sides',
  'Close-ups of every scratch, crack or dent',
  'Settings screen showing battery health',
  'Daylight, plain background, no filters',
]
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
    <PhotoUploader v-model="form.photos" :max="8" :error="errors.photos" />
    <aside class="rounded-2xl bg-surface p-5" aria-labelledby="photo-tips">
      <h3 id="photo-tips" class="flex items-center gap-2 font-semibold"><Camera class="size-4" aria-hidden="true" /> Photo tips</h3>
      <ul class="mt-3 space-y-2 text-sm text-muted">
        <li v-for="tip in TIPS" :key="tip" class="flex gap-2"><span aria-hidden="true">•</span>{{ tip }}</li>
      </ul>
      <p class="mt-4 text-sm text-muted">Listings with 5+ clear photos sell up to twice as fast and get fewer disputes.</p>
    </aside>
  </div>
</template>
