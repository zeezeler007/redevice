<script setup>
// Drag-drop uploader with previews, reordering, cover selection and removal.
// In mock mode files stay local as object URLs. The first photo is the cover.
import { computed, ref, useId } from 'vue'
import { ImagePlus, ChevronLeft, ChevronRight, Star, Trash2 } from 'lucide-vue-next'

const photos = defineModel({ type: Array, default: () => [] }) // [{ id, url, name, file? }]

const props = defineProps({
  label: { type: String, default: 'Photos' },
  max: { type: Number, default: 8 },
  maxSizeMb: { type: Number, default: 10 },
  error: { type: String, default: '' },
  helper: { type: String, default: 'JPG, PNG or WebP. The first photo is the cover.' },
})

const inputId = useId()
const input = ref(null)
const dragOver = ref(false)
const dragIndex = ref(null)
const localError = ref('')
const announcement = ref('')

const remaining = computed(() => props.max - photos.value.length)
const shownError = computed(() => props.error || localError.value)

function addFiles(fileList) {
  localError.value = ''
  const files = [...fileList].filter((f) => f.type.startsWith('image/'))
  if (files.length < fileList.length) localError.value = 'Only image files can be added.'
  const tooBig = files.filter((f) => f.size > props.maxSizeMb * 1024 * 1024)
  if (tooBig.length) localError.value = `Each photo must be under ${props.maxSizeMb}MB.`
  const accepted = files.filter((f) => !tooBig.includes(f)).slice(0, Math.max(0, remaining.value))
  if (files.length - tooBig.length > accepted.length) localError.value = `You can add up to ${props.max} photos.`
  const added = accepted.map((file) => ({
    id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    url: URL.createObjectURL(file),
    name: file.name,
    file,
  }))
  if (added.length) {
    photos.value = [...photos.value, ...added]
    announcement.value = `${added.length} photo${added.length > 1 ? 's' : ''} added. ${photos.value.length} of ${props.max}.`
  }
}

function onDrop(e) {
  dragOver.value = false
  if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files)
}

function onPick(e) {
  addFiles(e.target.files)
  e.target.value = ''
}

function move(from, to) {
  if (to < 0 || to >= photos.value.length || from === to) return
  const next = [...photos.value]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  photos.value = next
  announcement.value = to === 0 ? 'Photo set as cover.' : `Photo moved to position ${to + 1}.`
}

function remove(index) {
  const [removed] = photos.value.slice(index, index + 1)
  if (removed?.url?.startsWith('blob:')) URL.revokeObjectURL(removed.url)
  photos.value = photos.value.filter((_, i) => i !== index)
  announcement.value = 'Photo removed.'
}

// Reorder by dragging thumbnails
function onThumbDragStart(i, e) {
  dragIndex.value = i
  e.dataTransfer.effectAllowed = 'move'
}
function onThumbDrop(i) {
  if (dragIndex.value !== null) move(dragIndex.value, i)
  dragIndex.value = null
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <label :for="inputId" class="text-sm font-medium">{{ label }}</label>
      <span class="label-mono text-muted">{{ photos.length }}/{{ max }}</span>
    </div>

    <div
      v-if="remaining > 0"
      :class="[
        'relative flex flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-2 border-dashed px-6 py-10 text-center transition',
        dragOver ? 'border-brand bg-brand-soft' : shownError ? 'border-danger' : 'border-line hover:border-muted/60',
      ]"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
    >
      <span class="flex size-12 items-center justify-center rounded-full bg-surface">
        <ImagePlus class="size-5 text-muted" aria-hidden="true" />
      </span>
      <p class="font-medium">
        Drag photos here or
        <button type="button" class="font-semibold text-brand underline-offset-2 hover:underline" @click="input?.click()">browse</button>
      </p>
      <p class="text-sm text-muted">{{ helper }}</p>
      <input :id="inputId" ref="input" type="file" accept="image/*" multiple class="sr-only" @change="onPick" />
    </div>

    <p v-if="shownError" class="text-sm text-danger" role="alert">{{ shownError }}</p>

    <ul v-if="photos.length" class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      <li
        v-for="(photo, i) in photos"
        :key="photo.id"
        draggable="true"
        :class="['group relative overflow-hidden rounded-2xl border bg-surface', i === 0 ? 'border-brand' : 'border-line', dragIndex === i && 'opacity-40']"
        @dragstart="onThumbDragStart(i, $event)"
        @dragover.prevent
        @drop.prevent="onThumbDrop(i)"
        @dragend="dragIndex = null"
      >
        <img :src="photo.url" :alt="`Photo ${i + 1}${i === 0 ? ' (cover)' : ''}`" class="aspect-square w-full object-cover" />
        <span v-if="i === 0" class="label-mono absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 text-[10px] text-brand-fg">Cover</span>
        <div class="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6">
          <div class="flex gap-1">
            <button type="button" class="thumb-btn" :disabled="i === 0" :aria-label="`Move photo ${i + 1} left`" @click="move(i, i - 1)">
              <ChevronLeft class="size-4" aria-hidden="true" />
            </button>
            <button type="button" class="thumb-btn" :disabled="i === photos.length - 1" :aria-label="`Move photo ${i + 1} right`" @click="move(i, i + 1)">
              <ChevronRight class="size-4" aria-hidden="true" />
            </button>
          </div>
          <div class="flex gap-1">
            <button v-if="i !== 0" type="button" class="thumb-btn" :aria-label="`Make photo ${i + 1} the cover`" @click="move(i, 0)">
              <Star class="size-4" aria-hidden="true" />
            </button>
            <button type="button" class="thumb-btn hover:bg-danger-strong!" :aria-label="`Remove photo ${i + 1}`" @click="remove(i)">
              <Trash2 class="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </li>
    </ul>

    <p class="sr-only" aria-live="polite">{{ announcement }}</p>
  </div>
</template>

<style scoped>
.thumb-btn {
  display: flex;
  width: 2rem;
  height: 2rem;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  background: rgb(255 255 255 / 0.18);
  color: #fff;
  backdrop-filter: blur(4px);
  transition: background 0.2s;
}
.thumb-btn:hover:not(:disabled) {
  background: rgb(255 255 255 / 0.32);
}
.thumb-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
</style>
