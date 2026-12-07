<script setup>
// Renders the dialog requested through useConfirm(). Mounted once in App.vue.
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useUiStore } from '@/stores/ui'
import BaseModal from './BaseModal.vue'
import BaseButton from './BaseButton.vue'

const ui = useUiStore()
const { confirmState } = storeToRefs(ui)

const open = computed({
  get: () => Boolean(confirmState.value),
  set: (v) => {
    if (!v) ui.settleConfirm(false)
  },
})
</script>

<template>
  <BaseModal v-model:open="open" size="sm" :title="confirmState?.title" :description="confirmState?.message">
    <slot />
    <template #footer>
      <BaseButton variant="ghost" @click="ui.settleConfirm(false)">{{ confirmState?.cancelText }}</BaseButton>
      <BaseButton :variant="confirmState?.danger ? 'danger' : 'primary'" @click="ui.settleConfirm(true)">
        {{ confirmState?.confirmText }}
      </BaseButton>
    </template>
  </BaseModal>
</template>
