<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ChevronDown, X, Wrench, Gavel, Tag, CirclePlus, CircleHelp, LifeBuoy, LayoutDashboard, LogOut, MessageCircle } from 'lucide-vue-next'
import { BRANDS, DEVICE_TYPES, modelsFor } from '@/config/catalog'
import { useAuthStore } from '@/stores/auth'
import { useSignInLink } from '@/composables/useSignInLink'
import { useMessagesStore } from '@/stores/messages'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { useToast } from '@/composables/useToast'
import AppLogo from './AppLogo.vue'
import ThemeToggle from './ThemeToggle.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const open = defineModel('open', { type: Boolean, default: false })

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const signInLink = useSignInLink()
const messages = useMessagesStore()
const { success } = useToast()

const panel = ref(null)
const expanded = ref(null)

useFocusTrap(panel, open, { onEscape: () => (open.value = false) })

// Close whenever navigation happens.
watch(
  () => route.fullPath,
  () => (open.value = false),
)

const toggleBrand = (slug) => (expanded.value = expanded.value === slug ? null : slug)

const extraLinks = [
  { label: 'Damaged & parts', to: '/search?grade=PARTS', icon: Wrench },
  { label: 'Auctions', to: '/search?type=auction', icon: Gavel },
  { label: 'Price guide', to: '/#worth', icon: Tag },
]
const helpLinks = [
  { label: 'Sell a device', to: '/dashboard/listings/new', icon: CirclePlus },
  { label: 'FAQ', to: '/faq', icon: CircleHelp },
  { label: 'Support', to: '/support', icon: LifeBuoy },
]

async function signOut() {
  open.value = false
  await auth.logout()
  success('Signed out', 'See you soon.')
  router.push('/')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="fixed inset-0 z-[55] bg-overlay lg:hidden" aria-hidden="true" @click="open = false" />
    </Transition>
    <Transition name="drawer">
      <div
        v-if="open"
        id="mobile-drawer"
        ref="panel"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabindex="-1"
        class="fixed inset-y-0 left-0 z-[56] flex h-dvh w-[88vw] max-w-sm flex-col bg-bg focus:outline-none lg:hidden"
      >
        <div class="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
          <AppLogo />
          <button
            type="button"
            class="-mr-2 flex size-10 items-center justify-center rounded-full hover:bg-surface"
            aria-label="Close menu"
            @click="open = false"
          >
            <X class="size-6" aria-hidden="true" />
          </button>
        </div>

        <!-- Scrollable middle -->
        <nav class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4" aria-label="Mobile">
          <p class="label-mono px-3 pb-2 text-muted">Shop by device</p>
          <ul class="mb-4 grid grid-cols-3 gap-2 px-1">
            <li v-for="t in DEVICE_TYPES" :key="t.value">
              <RouterLink :to="`/search?device=${t.value}`" class="block rounded-xl bg-surface px-2 py-3 text-center text-sm font-semibold hover:bg-surface-2">{{ t.label }}</RouterLink>
            </li>
          </ul>
          <p class="label-mono px-3 pb-2 text-muted">Shop by brand</p>
          <ul>
            <li v-for="brand in BRANDS" :key="brand.slug">
              <button
                type="button"
                class="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left font-medium hover:bg-surface"
                :aria-expanded="expanded === brand.slug"
                :aria-controls="`drawer-${brand.slug}`"
                @click="toggleBrand(brand.slug)"
              >
                {{ brand.name }}
                <ChevronDown :class="['size-4 text-muted transition-transform', expanded === brand.slug && 'rotate-180']" aria-hidden="true" />
              </button>
              <ul v-show="expanded === brand.slug" :id="`drawer-${brand.slug}`" class="mb-2 ml-3 border-l border-line pl-3">
                <li>
                  <RouterLink :to="`/search?brand=${brand.slug}`" class="block rounded-lg px-3 py-2 text-sm font-semibold text-brand hover:bg-surface">
                    All {{ brand.name }}
                  </RouterLink>
                </li>
                <li v-for="model in modelsFor(brand.slug)" :key="model">
                  <RouterLink
                    :to="{ path: '/search', query: { brand: brand.slug, model } }"
                    class="block rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface hover:text-fg"
                  >
                    {{ model }}
                  </RouterLink>
                </li>
              </ul>
            </li>
          </ul>

          <div class="my-3 h-px bg-line" />
          <ul>
            <li v-for="link in extraLinks" :key="link.label">
              <RouterLink :to="link.to" class="flex items-center gap-3 rounded-xl px-3 py-3 font-medium hover:bg-surface">
                <component :is="link.icon" class="size-5 text-muted" aria-hidden="true" /> {{ link.label }}
              </RouterLink>
            </li>
          </ul>

          <div class="my-3 h-px bg-line" />
          <ul>
            <li v-if="auth.isAuthenticated">
              <RouterLink to="/dashboard/messages" class="flex items-center gap-3 rounded-xl px-3 py-3 font-medium hover:bg-surface">
                <MessageCircle class="size-5 text-muted" aria-hidden="true" /> Messages
                <span v-if="messages.unread" class="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-brand-fg">{{ messages.unread }}<span class="sr-only"> unread</span></span>
              </RouterLink>
            </li>
            <li v-for="link in helpLinks" :key="link.label">
              <RouterLink :to="link.to" class="flex items-center gap-3 rounded-xl px-3 py-3 font-medium hover:bg-surface">
                <component :is="link.icon" class="size-5 text-muted" aria-hidden="true" /> {{ link.label }}
              </RouterLink>
            </li>
          </ul>
        </nav>

        <!-- Pinned bottom -->
        <div class="shrink-0 space-y-3 border-t border-line px-4 pt-3 pb-safe">
          <ThemeToggle variant="switch" />
          <template v-if="auth.isAuthenticated">
            <BaseButton to="/dashboard" block><LayoutDashboard class="size-4" aria-hidden="true" /> Dashboard</BaseButton>
            <BaseButton variant="outline" block @click="signOut"><LogOut class="size-4" aria-hidden="true" /> Sign out</BaseButton>
          </template>
          <template v-else>
            <BaseButton to="/register" block>Create account</BaseButton>
            <BaseButton :to="signInLink" variant="outline" block>Sign in</BaseButton>
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
