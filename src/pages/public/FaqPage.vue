<script setup>
import { computed, ref } from 'vue'
import { Plus, Search, LifeBuoy, SearchX } from 'lucide-vue-next'
import { FAQS, FAQ_CATEGORIES } from '@/content/faq'
import BaseButton from '@/components/ui/BaseButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'

const query = ref('')
const category = ref('all')

const tabs = [{ id: 'all', label: 'All' }, ...FAQ_CATEGORIES]

const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  return FAQS.filter((f) => category.value === 'all' || f.category === category.value).filter(
    (f) => !q || q.split(/\s+/).every((word) => `${f.q} ${f.a}`.toLowerCase().includes(word)),
  )
})

const grouped = computed(() =>
  FAQ_CATEGORIES.map((c) => ({ ...c, items: results.value.filter((f) => f.category === c.id) })).filter((g) => g.items.length),
)

function onTabKey(e, index) {
  const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const next = (index + step + tabs.length) % tabs.length
  category.value = tabs[next].id
  e.currentTarget.parentElement.children[next]?.focus()
}
</script>

<template>
  <div class="container-page py-10 lg:py-16">
    <header class="max-w-3xl">
      <p class="label-mono text-muted">( Help centre )</p>
      <h1 class="display mt-3 text-[clamp(3rem,9vw,6.5rem)]">Questions, answered</h1>
      <p class="mt-4 text-lg text-muted">Buying, selling, grading, escrow and more. <span class="label-mono">( Draft copy )</span></p>
    </header>

    <div class="relative mt-8 max-w-2xl">
      <label for="faq-search" class="sr-only">Search questions</label>
      <Search class="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        id="faq-search"
        v-model="query"
        type="search"
        placeholder="Search questions, e.g. “refund” or “grade”"
        class="h-14 w-full rounded-full border border-line bg-surface pl-12 pr-4 text-base focus:border-brand focus:bg-bg focus:outline-none focus:ring-2 focus:ring-brand/30"
      />
    </div>

    <div role="tablist" aria-label="Question categories" class="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <button
        v-for="(t, i) in tabs"
        :key="t.id"
        type="button"
        role="tab"
        :aria-selected="category === t.id"
        aria-controls="faq-list"
        :tabindex="category === t.id ? 0 : -1"
        :class="['h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition', category === t.id ? 'bg-inverse text-inverse-fg' : 'border border-line hover:bg-surface']"
        @click="category = t.id"
        @keydown="onTabKey($event, i)"
      >
        {{ t.label }}
      </button>
    </div>

    <div class="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div id="faq-list" role="tabpanel" aria-live="polite">
        <EmptyState
          v-if="!results.length"
          :icon="SearchX"
          title="No questions match"
          message="Try other words, or ask our team directly."
          action-label="Contact support"
          action-to="/support"
        />
        <div v-for="group in grouped" :key="group.id" class="mb-10">
          <h2 class="display text-3xl">{{ group.label }}</h2>
          <div class="mt-4 divide-y divide-line border-y border-line">
            <details v-for="item in group.items" :id="item.id" :key="item.id" class="group scroll-mt-36">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {{ item.q }}
                <Plus class="size-5 shrink-0 transition group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p class="max-w-2xl pb-6 text-muted">{{ item.a }}</p>
            </details>
          </div>
        </div>
      </div>

      <aside class="lg:sticky lg:top-36 lg:self-start">
        <div class="rounded-[var(--radius-card)] bg-surface p-6">
          <LifeBuoy class="size-7 text-brand" aria-hidden="true" />
          <h2 class="mt-4 text-xl font-bold">Still need help?</h2>
          <p class="mt-2 text-muted">Our support team replies within 24 hours, every day.</p>
          <BaseButton to="/support" class="mt-5" block>Contact support</BaseButton>
          <RouterLink to="/dashboard/orders" class="mt-3 block text-center text-sm font-semibold text-brand hover:underline">Problem with an order?</RouterLink>
        </div>
      </aside>
    </div>
  </div>
</template>
