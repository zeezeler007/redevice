<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { DASHBOARD_NAV } from '@/config/navigation'
import { centerActiveChild } from '@/utils/scroll'
import { useMessagesStore } from '@/stores/messages'

const route = useRoute()
const messages = useMessagesStore()
const badgeCount = (item) => (item.badge === 'messages' ? messages.unread : 0)
const tabs = ref(null)

function isActive(item) {
  const path = route.path
  if (item.exact) return path === item.to
  if (item.exclude?.includes(path)) return false
  return [item.to, ...(item.also || [])].some((p) => path === p || path.startsWith(`${p}/`))
}

watch(
  () => route.path,
  async () => {
    await nextTick()
    centerActiveChild(tabs.value)
  },
)

onMounted(() => centerActiveChild(tabs.value, undefined, false))
</script>

<template>
  <!-- Desktop sidebar -->
  <nav class="hidden lg:block" aria-label="Dashboard">
    <ul class="sticky top-28 flex flex-col gap-1">
      <li v-for="item in DASHBOARD_NAV" :key="item.to">
        <RouterLink
          :to="item.to"
          :aria-current="isActive(item) ? 'page' : undefined"
          :class="[
            'flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-[15px] font-medium transition',
            isActive(item) ? 'bg-inverse text-inverse-fg' : 'text-fg hover:bg-surface',
          ]"
        >
          <component :is="item.icon" class="size-4.5" aria-hidden="true" />
          {{ item.label }}
          <span v-if="badgeCount(item)" class="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-fg">
            {{ badgeCount(item) }}<span class="sr-only"> unread</span>
          </span>
        </RouterLink>
      </li>
    </ul>
  </nav>

  <!-- Mobile tabs -->
  <nav class="-mx-4 border-b border-line sm:-mx-6 lg:hidden" aria-label="Dashboard">
    <ul ref="tabs" class="no-scrollbar relative flex gap-1.5 overflow-x-auto px-4 py-3 sm:px-6">
      <li v-for="item in DASHBOARD_NAV" :key="item.to" class="shrink-0">
        <RouterLink
          :to="item.to"
          :aria-current="isActive(item) ? 'page' : undefined"
          :class="[
            'inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-medium',
            isActive(item) ? 'bg-inverse text-inverse-fg' : 'bg-surface text-fg',
          ]"
        >
          <component :is="item.icon" class="size-4" aria-hidden="true" />
          {{ item.label }}
          <span v-if="badgeCount(item)" class="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-fg">
            {{ badgeCount(item) }}<span class="sr-only"> unread</span>
          </span>
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>
