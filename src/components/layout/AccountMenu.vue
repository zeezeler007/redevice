<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronDown, LayoutDashboard, MessageCircle, Package, Settings, LogOut } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { initials } from '@/utils/format'

const auth = useAuthStore()
const router = useRouter()
const { success } = useToast()

const open = ref(false)
const root = ref(null)
const button = ref(null)
const menu = ref(null)

const items = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Orders', to: '/dashboard/orders', icon: Package },
  { label: 'Messages', to: '/dashboard/messages', icon: MessageCircle },
  { label: 'Account', to: '/dashboard/account', icon: Settings },
]

const menuItems = () => [...(menu.value?.querySelectorAll('[role="menuitem"]') || [])]

async function openMenu(focusIndex = 0) {
  open.value = true
  await nextTick()
  const list = menuItems()
  list.at(focusIndex)?.focus()
}

function close(refocus = true) {
  open.value = false
  if (refocus) button.value?.focus()
}

function onButtonKey(e) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    openMenu(0)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    openMenu(-1)
  }
}

function onMenuKey(e) {
  const list = menuItems()
  const i = list.indexOf(document.activeElement)
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    list[(i + 1) % list.length].focus()
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    list[(i - 1 + list.length) % list.length].focus()
  } else if (e.key === 'Home') {
    e.preventDefault()
    list[0].focus()
  } else if (e.key === 'End') {
    e.preventDefault()
    list.at(-1).focus()
  } else if (e.key === 'Escape') {
    e.preventDefault()
    close()
  } else if (e.key === 'Tab') {
    close(false)
  }
}

function onDocClick(e) {
  if (open.value && !root.value?.contains(e.target)) close(false)
}

async function signOut() {
  close(false)
  await auth.logout()
  success('Signed out', 'See you soon.')
  router.push('/')
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <div ref="root" class="relative">
    <button
      ref="button"
      type="button"
      aria-haspopup="menu"
      :aria-expanded="open"
      aria-controls="account-menu"
      class="flex items-center gap-1.5 rounded-full p-1 pr-2 hover:bg-surface"
      @click="open ? close() : openMenu()"
      @keydown="onButtonKey"
    >
      <span class="flex size-8 items-center justify-center overflow-hidden rounded-full bg-highlight text-xs font-bold text-highlight-fg">
        <img v-if="auth.user?.avatarUrl" :src="auth.user.avatarUrl" alt="" class="size-full object-cover" />
        <template v-else>{{ initials(auth.user?.name) }}</template>
      </span>
      <span class="sr-only">Account menu for {{ auth.user?.name }}</span>
      <ChevronDown :class="['size-4 text-muted transition', open && 'rotate-180']" aria-hidden="true" />
    </button>

    <Transition name="pop">
      <div
        v-if="open"
        id="account-menu"
        ref="menu"
        role="menu"
        aria-label="Account"
        class="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-line bg-bg p-2"
        @keydown="onMenuKey"
      >
        <div class="border-b border-line px-3 pb-3 pt-2">
          <p class="truncate font-semibold">{{ auth.user?.name }}</p>
          <p class="truncate text-sm text-muted">{{ auth.user?.email }}</p>
        </div>
        <div class="py-1">
          <RouterLink
            v-for="item in items"
            :key="item.to"
            :to="item.to"
            role="menuitem"
            tabindex="-1"
            class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-surface focus:bg-surface focus:outline-none"
            @click="close(false)"
          >
            <component :is="item.icon" class="size-4 text-muted" aria-hidden="true" />
            {{ item.label }}
          </RouterLink>
        </div>
        <div class="border-t border-line pt-1">
          <button
            type="button"
            role="menuitem"
            tabindex="-1"
            class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-surface focus:bg-surface focus:outline-none"
            @click="signOut"
          >
            <LogOut class="size-4 text-muted" aria-hidden="true" /> Sign out
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
