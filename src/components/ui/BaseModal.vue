<script setup>
import { computed, ref, useId } from 'vue'
import { X } from 'lucide-vue-next'
import { useFocusTrap } from '@/composables/useFocusTrap'

const open = defineModel('open', { type: Boolean, default: false })

const props = defineProps({
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  size: { type: String, default: 'md' }, // sm | md | lg
  // 'center' dialog, or 'sheet': a bottom sheet on mobile, centered on larger screens
  variant: { type: String, default: 'center' },
  persistent: Boolean, // ignore backdrop clicks and Escape
  hideClose: Boolean,
})

const emit = defineEmits(['close'])

const panel = ref(null)
const titleId = useId()
const descId = useId()

function close() {
  open.value = false
  emit('close')
}

function requestClose() {
  if (!props.persistent) close()
}

useFocusTrap(panel, open, { onEscape: requestClose })

const widths = { sm: 'sm:max-w-sm', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' }
const isSheet = computed(() => props.variant === 'sheet')
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="fixed inset-0 z-[60] bg-overlay" aria-hidden="true" @click="requestClose" />
    </Transition>
    <Transition :name="isSheet ? 'sheet' : 'pop'">
      <div
        v-if="open"
        :class="[
          'pointer-events-none fixed inset-0 z-[61] flex justify-center',
          isSheet ? 'items-end sm:items-center sm:p-4' : 'items-center p-4',
        ]"
      >
        <div
          ref="panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="title ? titleId : undefined"
          :aria-describedby="description ? descId : undefined"
          tabindex="-1"
          :class="[
            'pointer-events-auto flex max-h-[90dvh] w-full flex-col border border-line bg-bg focus:outline-none',
            widths[size],
            isSheet ? 'rounded-t-[var(--radius-card)] sm:rounded-[var(--radius-card)]' : 'rounded-[var(--radius-card)]',
          ]"
        >
          <div v-if="isSheet" class="flex justify-center pt-3 sm:hidden" aria-hidden="true">
            <span class="h-1.5 w-10 rounded-full bg-line" />
          </div>
          <header v-if="title || !hideClose" class="flex items-start justify-between gap-4 px-6 pt-5">
            <div>
              <h2 v-if="title" :id="titleId" class="text-lg font-semibold">{{ title }}</h2>
              <p v-if="description" :id="descId" class="mt-1 text-sm text-muted">{{ description }}</p>
            </div>
            <button
              v-if="!hideClose"
              type="button"
              class="-mr-2 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg"
              aria-label="Close"
              @click="close"
            >
              <X class="size-5" aria-hidden="true" />
            </button>
          </header>
          <div class="overflow-y-auto px-6 py-5">
            <slot :close="close" />
          </div>
          <footer v-if="$slots.footer" :class="['flex flex-wrap justify-end gap-3 border-t border-line px-6 py-4', isSheet && 'pb-safe']">
            <slot name="footer" :close="close" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
