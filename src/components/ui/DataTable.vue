<script setup>
// Table on md+ screens, stacked cards below. Customise a cell with
// <template #cell-amount="{ row, value }">…</template>.
import BaseSkeleton from './BaseSkeleton.vue'

defineProps({
  // [{ key, label, align: 'left'|'right'|'center', mono, class, hideOnMobile }]
  columns: { type: Array, required: true },
  rows: { type: Array, default: () => [] },
  rowKey: { type: String, default: 'id' },
  loading: Boolean,
  skeletonRows: { type: Number, default: 5 },
  caption: { type: String, default: '' },
  clickable: Boolean,
})

const emit = defineEmits(['row-click'])

const alignClass = (align) => (align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left')
const onKey = (e, row) => {
  if (e.key === 'Enter') emit('row-click', row)
}
</script>

<template>
  <div>
    <!-- Desktop -->
    <div class="hidden overflow-x-auto rounded-[var(--radius-card)] border border-line md:block">
      <table class="w-full border-collapse text-sm">
        <caption v-if="caption" class="sr-only">{{ caption }}</caption>
        <thead class="bg-surface">
          <tr>
            <th
              v-for="col in columns"
              :key="col.key"
              scope="col"
              :class="['label-mono whitespace-nowrap px-4 py-3 font-medium text-muted', alignClass(col.align)]"
            >
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <template v-if="loading">
            <tr v-for="i in skeletonRows" :key="`s${i}`" class="border-t border-line">
              <td v-for="col in columns" :key="col.key" class="px-4 py-4"><BaseSkeleton variant="line" /></td>
            </tr>
          </template>
          <template v-else>
            <tr
              v-for="row in rows"
              :key="row[rowKey]"
              :tabindex="clickable ? 0 : undefined"
              :class="['border-t border-line transition-colors', clickable && 'cursor-pointer hover:bg-surface focus-visible:bg-surface']"
              @click="clickable && emit('row-click', row)"
              @keydown="clickable && onKey($event, row)"
            >
              <td
                v-for="col in columns"
                :key="col.key"
                :class="['px-4 py-3.5 align-middle', alignClass(col.align), col.mono && 'font-mono text-xs tracking-wide', col.class]"
              >
                <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">{{ row[col.key] }}</slot>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Mobile -->
    <ul class="flex flex-col gap-3 md:hidden">
      <template v-if="loading">
        <li v-for="i in Math.min(skeletonRows, 3)" :key="`m${i}`" class="card p-4">
          <BaseSkeleton variant="line" :lines="3" />
        </li>
      </template>
      <template v-else>
        <li
          v-for="row in rows"
          :key="row[rowKey]"
          :tabindex="clickable ? 0 : undefined"
          :class="['card p-4', clickable && 'cursor-pointer active:bg-surface-2']"
          @click="clickable && emit('row-click', row)"
          @keydown="clickable && onKey($event, row)"
        >
          <dl class="flex flex-col gap-2">
            <template v-for="col in columns" :key="col.key">
              <div v-if="!col.hideOnMobile" class="flex items-start justify-between gap-4">
                <dt class="label-mono shrink-0 text-muted">{{ col.label }}</dt>
                <dd :class="['min-w-0 text-right text-sm', col.mono && 'font-mono text-xs tracking-wide']">
                  <slot :name="`cell-${col.key}`" :row="row" :value="row[col.key]">{{ row[col.key] }}</slot>
                </dd>
              </div>
            </template>
          </dl>
        </li>
      </template>
    </ul>

    <slot v-if="!loading && !rows.length" name="empty" />
  </div>
</template>
