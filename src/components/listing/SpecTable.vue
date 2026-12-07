<script setup>
import { computed } from 'vue'
import { brandBySlug, deviceTypeLabel } from '@/config/catalog'
import { formatDate } from '@/utils/format'
import StatusPill from '@/components/ui/StatusPill.vue'
import { LOCK_LABELS } from './listingMeta'

const props = defineProps({
  listing: { type: Object, required: true },
})

const rows = computed(() => {
  const l = props.listing
  const noImei = l.imeiCheck?.status === 'not_applicable'
  return [
    { label: 'Type', value: deviceTypeLabel(l.deviceType) },
    { label: 'Brand', value: brandBySlug(l.brand)?.name || l.brand },
    { label: 'Model', value: l.model },
    { label: 'Storage', value: l.storage },
    l.ram && { label: 'RAM', value: l.ram },
    { label: 'Colour', value: l.colour },
    l.networkLock && { label: 'Network', value: LOCK_LABELS[l.networkLock] || l.networkLock },
    { label: 'Battery health', value: l.batteryHealth === null ? 'Unknown' : `${l.batteryHealth}%` },
    !noImei && { label: 'IMEI', value: l.imei || '—' },
    !noImei && { label: 'IMEI check', key: 'imei' },
    { label: 'Faults', key: 'faults' },
  ].filter(Boolean)
})
</script>

<template>
  <dl class="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line font-mono text-[13px]">
    <div v-for="row in rows" :key="row.label" class="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-4 py-3 sm:px-5">
      <dt class="label-mono self-center text-muted">{{ row.label }}</dt>
      <dd class="min-w-0 break-words">
        <template v-if="row.key === 'imei'">
          <span class="flex flex-wrap items-center gap-2">
            <StatusPill :status="listing.imeiCheck.status" />
            <span v-if="listing.imeiCheck.checkedAt" class="text-xs text-muted">{{ formatDate(listing.imeiCheck.checkedAt) }}</span>
          </span>
        </template>
        <template v-else-if="row.key === 'faults'">
          <ul v-if="listing.faults.length" class="space-y-1">
            <li v-for="fault in listing.faults" :key="fault" class="text-danger-strong">• {{ fault }}</li>
          </ul>
          <span v-else>None reported</span>
        </template>
        <template v-else>{{ row.value }}</template>
      </dd>
    </div>
  </dl>
</template>
