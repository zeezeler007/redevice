<script setup>
import { ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search } from 'lucide-vue-next'

defineProps({
  size: { type: String, default: 'md' }, // md | lg
})

const emit = defineEmits(['submitted'])
const route = useRoute()
const router = useRouter()
const input = ref(null)
const q = ref('')
const inputId = useId()

// Keep the box in sync with the current search.
watch(
  () => route.query.q,
  (value) => {
    q.value = route.path === '/search' ? String(value || '') : q.value
  },
  { immediate: true },
)

function submit() {
  const query = { ...(route.path === '/search' ? route.query : {}), q: q.value.trim() || undefined }
  delete query.page
  router.push({ path: '/search', query })
  emit('submitted')
}

defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <form role="search" class="relative w-full" @submit.prevent="submit">
    <label :for="inputId" class="sr-only">Search devices</label>
    <Search class="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
    <input
      :id="inputId"
      ref="input"
      v-model="q"
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      placeholder="Search make, model, IMEI or fault…"
      :class="[
        'w-full rounded-full border border-line bg-surface pl-12 pr-4 text-fg placeholder:text-muted transition',
        'focus:border-brand focus:bg-bg focus:outline-none focus:ring-2 focus:ring-brand/30',
        size === 'lg' ? 'h-14 text-base' : 'h-11 text-[15px]',
      ]"
    />
  </form>
</template>
