<script setup>
import { Paperclip } from 'lucide-vue-next'
import { formatRelative, initials, orderNumber } from '@/utils/format'
import BaseSkeleton from '@/components/ui/BaseSkeleton.vue'

defineProps({
  conversations: { type: Array, default: () => [] },
  activeId: { type: String, default: '' },
  loading: Boolean,
})

function preview(c) {
  const m = c.lastMessage
  if (!m) return 'No messages yet'
  const who = m.role === 'system' ? '' : m.senderId === c.other.id ? '' : 'You: '
  return `${who}${m.body || 'Photo'}`
}
</script>

<template>
  <ul v-if="loading && !conversations.length" class="divide-y divide-line" aria-busy="true">
    <li v-for="i in 4" :key="i" class="flex gap-3 p-4">
      <BaseSkeleton variant="circle" class="size-11 shrink-0" />
      <div class="flex-1"><BaseSkeleton variant="line" :lines="2" /></div>
    </li>
  </ul>
  <ul v-else class="divide-y divide-line">
    <li v-for="c in conversations" :key="c.id">
      <RouterLink
        :to="`/dashboard/messages/${c.id}`"
        :aria-current="String(c.id) === activeId ? 'page' : undefined"
        :class="['flex gap-3 p-4 transition', String(c.id) === activeId ? 'bg-surface' : 'hover:bg-surface/60']"
      >
        <span class="relative shrink-0">
          <img v-if="c.listing?.photo" :src="c.listing.photo" alt="" width="44" height="44" class="size-11 rounded-xl border border-line object-cover" />
          <span class="absolute -bottom-1 -right-1 flex size-6 items-center justify-center overflow-hidden rounded-full border-2 border-bg bg-highlight text-[9px] font-bold text-highlight-fg">
            <img v-if="c.other.avatarUrl" :src="c.other.avatarUrl" alt="" class="size-full object-cover" />
            <template v-else>{{ initials(c.other.name) }}</template>
          </span>
        </span>
        <span class="min-w-0 flex-1">
          <span class="flex items-baseline justify-between gap-2">
            <span :class="['truncate', c.unreadCount ? 'font-bold' : 'font-semibold']">{{ c.other.name }}</span>
            <span class="label-mono shrink-0 text-[10px] text-muted">{{ formatRelative(c.updatedAt) }}</span>
          </span>
          <span class="label-mono block truncate text-[10px] text-muted">
            {{ c.role === 'buyer' ? 'Buying' : 'Selling' }}<template v-if="c.orderId"> · {{ orderNumber(c.orderId) }}</template> · {{ c.listing?.title }}
          </span>
          <span class="mt-0.5 flex items-center gap-2">
            <span :class="['line-clamp-1 flex-1 text-sm', c.unreadCount ? 'font-medium text-fg' : 'text-muted']">
              <Paperclip v-if="c.lastMessage?.attachments && !c.lastMessage.body" class="mr-1 inline size-3.5" aria-hidden="true" />{{ preview(c) }}
            </span>
            <span v-if="c.unreadCount" class="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-fg">
              {{ c.unreadCount }}<span class="sr-only"> unread</span>
            </span>
          </span>
        </span>
      </RouterLink>
    </li>
  </ul>
</template>
