<script setup>
// Toast region. Mounted once in App.vue; push toasts with useToast().
import { storeToRefs } from 'pinia'
import { CircleCheck, CircleAlert, Info, TriangleAlert, X } from 'lucide-vue-next'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const { toasts } = storeToRefs(ui)

const icons = { success: CircleCheck, error: CircleAlert, warning: TriangleAlert, info: Info }
const tones = { success: 'text-success', error: 'text-danger', warning: 'text-warning', info: 'text-brand' }
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex flex-col items-center gap-2 p-4 pb-safe sm:items-end sm:p-6"
      aria-live="polite"
      aria-relevant="additions"
    >
      <TransitionGroup name="toast">
        <div
          v-for="t in toasts"
          :key="t.id"
          :role="t.type === 'error' ? 'alert' : 'status'"
          class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-line bg-bg p-4"
        >
          <component :is="icons[t.type] || Info" :class="['mt-0.5 size-5 shrink-0', tones[t.type]]" aria-hidden="true" />
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold">{{ t.title }}</p>
            <p v-if="t.message" class="mt-0.5 text-sm text-muted">{{ t.message }}</p>
            <RouterLink
              v-if="t.action?.to"
              :to="t.action.to"
              class="mt-2 inline-block text-sm font-semibold text-brand hover:underline"
              @click="ui.dismissToast(t.id)"
            >
              {{ t.action.label }}
            </RouterLink>
          </div>
          <button
            type="button"
            class="-m-1 flex size-7 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg"
            aria-label="Dismiss notification"
            @click="ui.dismissToast(t.id)"
          >
            <X class="size-4" aria-hidden="true" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
