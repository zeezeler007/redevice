<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { CATEGORY_LINKS, CATEGORY_KEYS } from '@/config/navigation'
import { centerActiveChild } from '@/utils/scroll'

const route = useRoute()
const scroller = ref(null)

function isActive(item) {
  if (!item.query || route.path !== '/search') return false
  return CATEGORY_KEYS.every((key) => (route.query[key] || undefined) === item.query[key])
}

// Keep the active pill visible when the bar is scrolled sideways.
watch(
  () => route.fullPath,
  async () => {
    await nextTick()
    centerActiveChild(scroller.value)
  },
)

onMounted(() => centerActiveChild(scroller.value, undefined, false))
</script>

<template>
  <nav aria-label="Categories" class="border-t border-line">
    <div class="container-page">
      <ul ref="scroller" class="no-scrollbar relative -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 py-2.5">
        <template v-for="(item, i) in CATEGORY_LINKS" :key="item.label || `d${i}`">
          <li v-if="item.divider" class="mx-1.5 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
          <li v-else class="shrink-0">
            <RouterLink
              :to="item.to"
              :aria-current="isActive(item) ? 'page' : undefined"
              :class="[
                'inline-flex h-9 items-center whitespace-nowrap rounded-full px-4 text-sm font-medium transition',
                isActive(item) ? 'bg-inverse text-inverse-fg' : 'text-fg hover:bg-surface',
              ]"
            >
              {{ item.label }}
            </RouterLink>
          </li>
        </template>
      </ul>
    </div>
  </nav>
</template>
