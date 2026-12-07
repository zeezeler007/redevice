<script setup>
import { computed, ref } from 'vue'
import { Plus, Landmark } from 'lucide-vue-next'
import { FEES, DELIVERY_OPTIONS, sellerFee, sellerPayout, buyerProtectionFee } from '@/config/fees'
import { formatMoney } from '@/utils/format'
import FormAlert from '@/components/ui/FormAlert.vue'
import BaseInput from '@/components/ui/BaseInput.vue'

const pct = (rate) => `${+(rate * 100).toFixed(2)}%`

const FEE_ROWS = [
  { name: 'Listing a device', who: 'Seller', amount: 'Free' },
  { name: 'Selling fee', who: 'Seller', amount: `${pct(FEES.sellerFeeRate)} of the sale price (min ${formatMoney(FEES.sellerFeeMin)})` },
  {
    name: 'Buyer protection (escrow + payment processing)',
    who: 'Buyer',
    amount: `${pct(FEES.buyerProtection.rate)} + ${formatMoney(FEES.buyerProtection.flat)}, capped at ${formatMoney(FEES.buyerProtection.cap)}`,
  },
  ...DELIVERY_OPTIONS.map((d) => ({ name: d.label, who: 'Buyer', amount: d.price ? formatMoney(d.price) : 'Free' })),
  { name: 'Payouts to your bank', who: 'Seller', amount: FEES.payout.fee ? formatMoney(FEES.payout.fee) : 'Free' },
  { name: 'Payout timing', who: 'Seller', amount: FEES.payout.timing },
  { name: 'Minimum payout', who: 'Seller', amount: formatMoney(FEES.payout.minimum) },
]

// Worked example
const price = ref(250000)
const amount = computed(() => Math.max(0, Math.round(Number(price.value) || 0)))

const FAQ = [
  { q: 'When is the selling fee taken?', a: 'Only when your device sells and the buyer accepts it. It’s deducted before the money reaches your available balance.' },
  { q: 'Do I pay anything if my device doesn’t sell?', a: 'No. Listing, editing, pausing and deleting listings are all free.' },
  { q: 'Why is there a buyer protection fee?', a: 'It pays for escrow and card processing, so the buyer’s money is held safely until they accept the device.' },
  { q: 'What happens to fees if an order is refunded?', a: 'The buyer gets everything back, including buyer protection. The seller isn’t charged a selling fee on refunded orders.' },
]
</script>

<template>
  <div class="space-y-12">
    <FormAlert tone="info" title="Placeholder numbers">
      All fees on this page come from <span class="font-mono">src/config/fees.js</span> and are placeholders until finance confirms them.
    </FormAlert>

    <section aria-labelledby="fee-table">
      <h2 id="fee-table" data-toc-label="Fee table" class="scroll-mt-36 text-2xl font-bold">Fees at a glance</h2>
      <div class="mt-5 overflow-hidden rounded-[var(--radius-card)] border border-line">
        <table class="w-full text-sm">
          <caption class="sr-only">ReDevice fees</caption>
          <thead class="bg-surface">
            <tr>
              <th scope="col" class="label-mono px-4 py-3 text-left font-medium text-muted">Fee</th>
              <th scope="col" class="label-mono hidden whitespace-nowrap px-4 py-3 text-left font-medium text-muted sm:table-cell">Paid by</th>
              <th scope="col" class="label-mono px-4 py-3 text-right font-medium text-muted">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in FEE_ROWS" :key="row.name" class="border-t border-line">
              <td class="px-4 py-3.5">
                {{ row.name }}
                <span class="block text-xs text-muted sm:hidden">Paid by {{ row.who.toLowerCase() }}</span>
              </td>
              <td class="hidden px-4 py-3.5 text-muted sm:table-cell">{{ row.who }}</td>
              <td class="px-4 py-3.5 text-right font-mono">{{ row.amount }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section aria-labelledby="calculator">
      <h2 id="calculator" data-toc-label="Worked example" class="scroll-mt-36 text-2xl font-bold">Worked example</h2>
      <div class="mt-5 grid gap-6 rounded-[var(--radius-card)] bg-surface p-5 sm:grid-cols-2 sm:p-7">
        <BaseInput v-model="price" label="Sell for" type="number" inputmode="numeric" min="0" step="1000" mono>
          <template #prefix><span class="font-mono text-sm">₦</span></template>
        </BaseInput>
        <div aria-live="polite">
          <p class="label-mono text-muted">You receive</p>
          <p class="mt-1 text-4xl font-bold tracking-tight">{{ formatMoney(sellerPayout(amount)) }}</p>
          <dl class="mt-3 space-y-1 text-sm">
            <div class="flex justify-between gap-4"><dt class="text-muted">Sale price</dt><dd class="font-mono">{{ formatMoney(amount) }}</dd></div>
            <div class="flex justify-between gap-4"><dt class="text-muted">Selling fee</dt><dd class="font-mono">−{{ formatMoney(amount ? sellerFee(amount) : 0) }}</dd></div>
            <div class="flex justify-between gap-4 border-t border-line pt-1"><dt class="text-muted">Buyer pays (before delivery)</dt><dd class="font-mono">{{ formatMoney(amount + (amount ? buyerProtectionFee(amount) : 0)) }}</dd></div>
          </dl>
        </div>
      </div>
    </section>

    <section aria-labelledby="payout-methods">
      <h2 id="payout-methods" data-toc-label="Payout methods" class="scroll-mt-36 text-2xl font-bold">Payout methods</h2>
      <div class="mt-5 flex gap-4 rounded-[var(--radius-card)] border border-line p-5">
        <Landmark class="size-6 shrink-0 text-brand" aria-hidden="true" />
        <div>
          <p class="font-semibold">Bank transfer to any Nigerian bank account</p>
          <p class="mt-1 text-sm text-muted">
            Add your bank in Account → Payout details, then request a payout from Transactions. Transfers are sent through Paystack and arrive in {{ FEES.payout.timing }}.
          </p>
        </div>
      </div>
    </section>

    <section aria-labelledby="fees-faq">
      <h2 id="fees-faq" data-toc-label="Fees FAQ" class="scroll-mt-36 text-2xl font-bold">Fees FAQ</h2>
      <div class="mt-5 divide-y divide-line border-y border-line">
        <details v-for="item in FAQ" :key="item.q" class="group">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
            {{ item.q }} <Plus class="size-5 shrink-0 transition group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p class="pb-5 text-muted">{{ item.a }}</p>
        </details>
      </div>
    </section>
  </div>
</template>
