<script setup>
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const page = defineModel({ type: Number, default: 1 })

const props = defineProps({
  total: { type: Number, required: true },
  pageSize: { type: Number, default: 12 },
})

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

// 1 … 4 5 6 … 12
const pages = computed(() => {
  const count = pageCount.value
  const current = page.value
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const set = new Set([1, count, current - 1, current, current + 1])
  const list = [...set].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b)
  return list.flatMap((p, i) => (i && p - list[i - 1] > 1 ? ['…', p] : [p]))
})

const go = (p) => {
  page.value = Math.min(pageCount.value, Math.max(1, p))
}
</script>

<template>
  <nav v-if="pageCount > 1" class="flex flex-wrap items-center justify-between gap-4" aria-label="Pagination">
    <p class="label-mono text-muted">Page {{ page }} of {{ pageCount }}</p>
    <ul class="flex items-center gap-1">
      <li>
        <button
          type="button"
          class="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface disabled:opacity-40"
          :disabled="page <= 1"
          aria-label="Previous page"
          @click="go(page - 1)"
        >
          <ChevronLeft class="size-4" aria-hidden="true" />
        </button>
      </li>
      <li v-for="(p, i) in pages" :key="`${p}-${i}`" class="hidden sm:block">
        <span v-if="p === '…'" class="flex size-10 items-center justify-center text-muted" aria-hidden="true">…</span>
        <button
          v-else
          type="button"
          :aria-current="p === page ? 'page' : undefined"
          :class="[
            'flex size-10 items-center justify-center rounded-full font-mono text-sm transition',
            p === page ? 'bg-inverse text-inverse-fg' : 'hover:bg-surface',
          ]"
          @click="go(p)"
        >
          {{ p }}
        </button>
      </li>
      <li>
        <button
          type="button"
          class="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface disabled:opacity-40"
          :disabled="page >= pageCount"
          aria-label="Next page"
          @click="go(page + 1)"
        >
          <ChevronRight class="size-4" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </nav>
</template>
