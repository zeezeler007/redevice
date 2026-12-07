<script setup>
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { MessageCircle } from 'lucide-vue-next'
import { messageService } from '@/services/messageService'
import { useMessagesStore, POLL_MS } from '@/stores/messages'
import { useRequest } from '@/composables/useRequest'
import DashHeader from '@/components/dashboard/DashHeader.vue'
import ConversationList from '@/components/messages/ConversationList.vue'
import ConversationThread from '@/components/messages/ConversationThread.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ErrorState from '@/components/ui/ErrorState.vue'

const route = useRoute()
const messagesStore = useMessagesStore()
const activeId = computed(() => (route.params.id ? String(route.params.id) : ''))

const { data, loading, error, run } = useRequest(() => messageService.list(), { immediate: true })

// Keep the list fresh while the inbox is open.
let timer
onMounted(() => {
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') run()
  }, POLL_MS)
})
onBeforeUnmount(() => clearInterval(timer))

function onChanged() {
  run()
  messagesStore.refreshUnread()
}
</script>

<template>
  <div>
    <DashHeader eyebrow="Inbox" title="Messages" :class="activeId && 'hidden lg:flex'">
      <template #description>Questions about listings, and chats with the other person on each order.</template>
    </DashHeader>

    <ErrorState v-if="error && !data" :message="error.message" @retry="run" />

    <EmptyState
      v-else-if="!loading && !data?.length"
      :icon="MessageCircle"
      title="No messages yet"
      message="Use “Ask the seller” on any listing, or message the other person from an order page."
      action-label="Browse devices"
      action-to="/search"
    />

    <div
      v-else
      class="grid h-[calc(100dvh-10rem)] min-h-[420px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[var(--radius-card)] border border-line lg:h-[calc(100dvh-17rem)] lg:min-h-[520px] lg:grid-cols-[320px_minmax(0,1fr)]"
    >
      <aside :class="['min-h-0 overflow-y-auto border-line lg:border-r', activeId && 'hidden lg:block']" aria-label="Conversations">
        <ConversationList :conversations="data || []" :active-id="activeId" :loading="loading" />
      </aside>
      <section :class="['min-h-0', activeId ? 'flex flex-col' : 'hidden lg:flex lg:flex-col']" aria-label="Conversation">
        <ConversationThread v-if="activeId" :id="activeId" :key="activeId" @changed="onChanged" />
        <div v-else class="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-muted">
          <MessageCircle class="size-10" aria-hidden="true" />
          <p>Choose a conversation to read it.</p>
        </div>
      </section>
    </div>
  </div>
</template>
