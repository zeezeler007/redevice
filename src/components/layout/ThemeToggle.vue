<script setup>
import { Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '@/composables/useTheme'

defineProps({
  variant: { type: String, default: 'icon' }, // icon | switch
})

const { isDark, toggle } = useTheme()
</script>

<template>
  <button
    v-if="variant === 'icon'"
    type="button"
    class="flex size-10 shrink-0 items-center justify-center rounded-full text-fg hover:bg-surface"
    :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
    @click="toggle"
  >
    <Sun v-if="isDark" class="size-5" aria-hidden="true" />
    <Moon v-else class="size-5" aria-hidden="true" />
  </button>

  <button
    v-else
    type="button"
    role="switch"
    :aria-checked="isDark"
    class="flex w-full items-center justify-between gap-4 rounded-2xl px-1 py-2 text-left"
    @click="toggle"
  >
    <span class="flex items-center gap-3 font-medium">
      <Moon class="size-5 text-muted" aria-hidden="true" /> Dark mode
    </span>
    <span :class="['relative h-7 w-12 shrink-0 rounded-full transition-colors', isDark ? 'bg-brand' : 'bg-line']" aria-hidden="true">
      <span :class="['absolute top-1 size-5 rounded-full bg-white transition-all', isDark ? 'left-6' : 'left-1']" />
    </span>
  </button>
</template>
