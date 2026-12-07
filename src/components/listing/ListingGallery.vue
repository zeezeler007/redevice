<script setup>
// Main image + thumbnails. Arrow keys and swipe change photo; click opens a zoomed view.
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-vue-next'
import BaseModal from '@/components/ui/BaseModal.vue'

const props = defineProps({
  photos: { type: Array, required: true },
  alt: { type: String, required: true },
})

const index = ref(0)
const zoomOpen = ref(false)
const count = computed(() => props.photos.length)
const current = computed(() => props.photos[index.value])

watch(
  () => props.photos,
  () => (index.value = 0),
)

const go = (i) => {
  index.value = (i + count.value) % count.value
}

function onKey(e) {
  if (e.key === 'ArrowRight') go(index.value + 1)
  else if (e.key === 'ArrowLeft') go(index.value - 1)
  else return
  e.preventDefault()
}

// Swipe on touch screens.
let startX = null
const onTouchStart = (e) => (startX = e.touches[0].clientX)
function onTouchEnd(e) {
  if (startX === null) return
  const dx = e.changedTouches[0].clientX - startX
  if (Math.abs(dx) > 40) go(index.value + (dx < 0 ? 1 : -1))
  startX = null
}
</script>

<template>
  <section aria-roledescription="carousel" :aria-label="`Photos of ${alt}`" class="flex flex-col gap-3" @keydown="onKey">
    <div
      class="group relative aspect-square overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface"
      @touchstart.passive="onTouchStart"
      @touchend="onTouchEnd"
    >
      <button type="button" class="block size-full cursor-zoom-in" :aria-label="`Zoom photo ${index + 1} of ${count}`" @click="zoomOpen = true">
        <img :src="current" :alt="`${alt} — photo ${index + 1} of ${count}`" width="800" height="800" class="size-full object-cover" />
      </button>
      <span class="label-mono pointer-events-none absolute bottom-3 right-3 rounded-full bg-bg/90 px-2.5 py-1 text-[10px]" aria-hidden="true">
        {{ index + 1 }} / {{ count }}
      </span>
      <ZoomIn class="pointer-events-none absolute right-3 top-3 hidden size-9 rounded-full bg-bg/90 p-2 opacity-0 transition group-hover:opacity-100 sm:block" aria-hidden="true" />
      <template v-if="count > 1">
        <button
          type="button"
          class="absolute left-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-bg/90 opacity-100 transition hover:bg-bg sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          aria-label="Previous photo"
          @click="go(index - 1)"
        >
          <ChevronLeft class="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-bg/90 opacity-100 transition hover:bg-bg sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          aria-label="Next photo"
          @click="go(index + 1)"
        >
          <ChevronRight class="size-5" aria-hidden="true" />
        </button>
      </template>
    </div>

    <ul v-if="count > 1" class="no-scrollbar flex gap-2 overflow-x-auto" aria-label="Choose a photo">
      <li v-for="(photo, i) in photos" :key="i" class="shrink-0">
        <button
          type="button"
          :aria-label="`Show photo ${i + 1}`"
          :aria-current="i === index ? 'true' : undefined"
          :class="['block size-16 overflow-hidden rounded-xl border-2 bg-surface transition sm:size-20', i === index ? 'border-fg' : 'border-transparent opacity-70 hover:opacity-100']"
          @click="index = i"
        >
          <img :src="photo" alt="" loading="lazy" width="80" height="80" class="size-full object-cover" />
        </button>
      </li>
    </ul>

    <BaseModal v-model:open="zoomOpen" size="lg" :title="`${alt} — photo ${index + 1} of ${count}`">
      <div class="relative" @keydown="onKey">
        <img :src="current" :alt="`${alt} — photo ${index + 1} of ${count}`" class="w-full rounded-2xl bg-surface" />
        <div v-if="count > 1" class="mt-4 flex justify-center gap-2">
          <button type="button" class="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface" aria-label="Previous photo" @click="go(index - 1)">
            <ChevronLeft class="size-5" aria-hidden="true" />
          </button>
          <button type="button" class="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface" aria-label="Next photo" @click="go(index + 1)">
            <ChevronRight class="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </BaseModal>
  </section>
</template>
