<script setup>
// Narrow reading column with a sticky table of contents built from the page's <h2 id="…"> headings.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
import { formatDate } from '@/utils/format'

const route = useRoute()
const content = ref(null)
const toc = ref([])
const activeId = ref('')

let mutationObserver
let spy

function buildToc() {
  const headings = [...(content.value?.querySelectorAll('h2[id]') || [])]
  toc.value = headings.map((h) => ({ id: h.id, text: h.dataset.tocLabel || h.textContent.replace('#', '').trim() }))
  spy?.disconnect()
  spy = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (visible[0]) activeId.value = visible[0].target.id
    },
    { rootMargin: '-120px 0px -65% 0px' },
  )
  headings.forEach((h) => spy.observe(h))
}

onMounted(() => {
  buildToc()
  mutationObserver = new MutationObserver(() => buildToc())
  mutationObserver.observe(content.value, { childList: true, subtree: true })
})

watch(
  () => route.path,
  async () => {
    await nextTick()
    buildToc()
  },
)

onBeforeUnmount(() => {
  mutationObserver?.disconnect()
  spy?.disconnect()
})
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <AppHeader />
    <div class="container-page flex-1 py-10 lg:py-16">
      <div class="mx-auto grid max-w-[1040px] gap-12 lg:grid-cols-[220px_minmax(0,720px)]">
        <aside class="hidden lg:block">
          <nav v-if="toc.length" class="sticky top-36" aria-label="On this page">
            <p class="label-mono text-muted">On this page</p>
            <ul class="mt-4 space-y-1 border-l border-line">
              <li v-for="item in toc" :key="item.id">
                <a
                  :href="`#${item.id}`"
                  :aria-current="activeId === item.id ? 'location' : undefined"
                  :class="[
                    '-ml-px block border-l-2 py-1.5 pl-4 text-sm transition',
                    activeId === item.id ? 'border-brand font-medium text-fg' : 'border-transparent text-muted hover:text-fg',
                  ]"
                >
                  {{ item.text }}
                </a>
              </li>
            </ul>
          </nav>
        </aside>

        <main id="main" class="min-w-0">
          <header class="mb-10 border-b border-line pb-8">
            <p class="label-mono text-muted">( {{ route.meta.eyebrow || 'Policies' }} )</p>
            <h1 class="display mt-3 text-5xl sm:text-6xl">{{ route.meta.title }}</h1>
            <p v-if="route.meta.lastUpdated" class="label-mono mt-4 text-muted">
              Last updated · {{ formatDate(route.meta.lastUpdated) }}
            </p>
          </header>
          <article ref="content">
            <slot />
          </article>
        </main>
      </div>
    </div>
    <AppFooter />
  </div>
</template>
