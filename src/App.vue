<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme } from '@/composables/useTheme'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import LegalLayout from '@/layouts/LegalLayout.vue'
import BaseToast from '@/components/ui/BaseToast.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'

useTheme({ init: true })

const route = useRoute()
const layouts = {
  default: DefaultLayout,
  auth: AuthLayout,
  dashboard: DashboardLayout,
  legal: LegalLayout,
}
const layout = computed(() => layouts[route.meta.layout] || DefaultLayout)
</script>

<template>
  <component :is="layout">
    <RouterView />
  </component>
  <BaseToast />
  <ConfirmDialog />
</template>
