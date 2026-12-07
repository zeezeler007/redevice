<script setup>
import { nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Menu, MessageCircle, Search, User, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useSignInLink } from '@/composables/useSignInLink'
import { useMessagesStore } from '@/stores/messages'
import AppLogo from './AppLogo.vue'
import SearchBar from './SearchBar.vue'
import ThemeToggle from './ThemeToggle.vue'
import AccountMenu from './AccountMenu.vue'
import CategoryBar from './CategoryBar.vue'
import MobileDrawer from './MobileDrawer.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

defineProps({
  showCategories: { type: Boolean, default: true },
})

const auth = useAuthStore()
const signInLink = useSignInLink()
const messages = useMessagesStore()
const route = useRoute()

const drawerOpen = ref(false)
const mobileSearchOpen = ref(false)
const mobileSearch = ref(null)

async function toggleMobileSearch() {
  mobileSearchOpen.value = !mobileSearchOpen.value
  if (mobileSearchOpen.value) {
    await nextTick()
    mobileSearch.value?.focus()
  }
}

watch(
  () => route.fullPath,
  () => (mobileSearchOpen.value = false),
)
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur supports-[backdrop-filter]:bg-bg/85">
    <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-fg">
      Skip to content
    </a>

    <div class="container-page flex h-16 items-center gap-3 lg:h-[72px] lg:gap-5">
      <!-- Mobile: hamburger -->
      <button
        type="button"
        class="-ml-2 flex size-10 items-center justify-center rounded-full hover:bg-surface lg:hidden"
        aria-label="Open menu"
        :aria-expanded="drawerOpen"
        aria-controls="mobile-drawer"
        @click="drawerOpen = true"
      >
        <Menu class="size-6" aria-hidden="true" />
      </button>

      <AppLogo />

      <!-- Desktop search -->
      <div class="mx-auto hidden w-full max-w-2xl lg:block">
        <SearchBar />
      </div>

      <div class="ml-auto flex items-center gap-1 lg:ml-0 lg:gap-2">
        <!-- Mobile: search + account icons -->
        <button
          type="button"
          class="flex size-10 items-center justify-center rounded-full hover:bg-surface lg:hidden"
          :aria-label="mobileSearchOpen ? 'Close search' : 'Search'"
          :aria-expanded="mobileSearchOpen"
          aria-controls="mobile-search"
          @click="toggleMobileSearch"
        >
          <X v-if="mobileSearchOpen" class="size-5" aria-hidden="true" />
          <Search v-else class="size-5" aria-hidden="true" />
        </button>
        <RouterLink
          v-if="auth.isAuthenticated"
          to="/dashboard/messages"
          class="relative flex size-10 items-center justify-center rounded-full hover:bg-surface lg:hidden"
          :aria-label="messages.unread ? `Messages, ${messages.unread} unread` : 'Messages'"
        >
          <MessageCircle class="size-5" aria-hidden="true" />
          <span v-if="messages.unread" class="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-strong px-1 text-[10px] font-bold text-white" aria-hidden="true">{{ messages.unread }}</span>
        </RouterLink>
        <RouterLink
          :to="auth.isAuthenticated ? '/dashboard' : signInLink"
          class="-mr-2 flex size-10 items-center justify-center rounded-full hover:bg-surface lg:hidden"
          :aria-label="auth.isAuthenticated ? 'Your dashboard' : 'Sign in'"
        >
          <User class="size-5" aria-hidden="true" />
        </RouterLink>

        <!-- Desktop actions -->
        <div class="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          <BaseButton to="/dashboard/listings/new" variant="primary">Sell a device</BaseButton>
          <template v-if="auth.isAuthenticated">
            <RouterLink
              to="/dashboard/messages"
              class="relative flex size-10 items-center justify-center rounded-full hover:bg-surface"
              :aria-label="messages.unread ? `Messages, ${messages.unread} unread` : 'Messages'"
            >
              <MessageCircle class="size-5" aria-hidden="true" />
              <span v-if="messages.unread" class="absolute right-0.5 top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-danger-strong px-1 text-[10px] font-bold text-white" aria-hidden="true">{{ messages.unread }}</span>
            </RouterLink>
            <AccountMenu />
          </template>
          <template v-else>
            <RouterLink :to="signInLink" class="whitespace-nowrap rounded-full px-3 py-2 font-semibold hover:bg-surface">Sign in</RouterLink>
            <BaseButton to="/register" variant="outline">Create account</BaseButton>
          </template>
        </div>
      </div>
    </div>

    <!-- Mobile search row -->
    <div v-show="mobileSearchOpen" id="mobile-search" class="container-page pb-3 lg:hidden">
      <SearchBar ref="mobileSearch" @submitted="mobileSearchOpen = false" />
    </div>

    <CategoryBar v-if="showCategories" />

    <MobileDrawer v-model:open="drawerOpen" />
  </header>
</template>
