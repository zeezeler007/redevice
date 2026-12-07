import { FEES } from '@/config/fees'
import { formatMoney } from '@/utils/format'
import { byNewest, code, fail, nextId, now, paginate, parseList, requireUser } from '../helpers'

const ESCROW_STATUSES = ['paid', 'shipped', 'delivered', 'disputed']

export function balances(db, userId) {
  const mine = db.transactions.filter((t) => t.userId === userId)
  const sum = (filter) => mine.filter(filter).reduce((total, t) => total + t.amount, 0)
  const earned = sum((t) => t.type === 'sale' && t.status === 'completed') - sum((t) => t.type === 'fee' && t.status === 'completed')
  const paidOut = sum((t) => t.type === 'payout' && t.status !== 'failed')
  const inEscrow = db.orders
    .filter((o) => o.sellerId === userId && ESCROW_STATUSES.includes(o.status))
    .reduce((total, o) => total + o.amount - o.sellerFee, 0)
  return { available: Math.max(0, earned - paidOut), inEscrow, totalEarned: earned }
}

export default [
  {
    method: 'GET',
    path: '/transactions',
    handler: (ctx) => {
      const user = requireUser(ctx)
      const types = parseList(ctx.query.type)
      const from = ctx.query.from ? new Date(ctx.query.from).getTime() : null
      // `to` is inclusive of the whole day.
      const to = ctx.query.to ? new Date(ctx.query.to).getTime() + 86399999 : null
      const list = ctx.db.transactions
        .filter((t) => t.userId === user.id)
        .filter((t) => !types.length || types.includes(t.type))
        .filter((t) => from === null || new Date(t.createdAt).getTime() >= from)
        .filter((t) => to === null || new Date(t.createdAt).getTime() <= to)
        .sort(byNewest)
      // pageSize=all is used by the CSV export.
      if (ctx.query.pageSize === 'all') return { items: list, total: list.length, page: 1, pageSize: list.length, pageCount: 1 }
      return paginate(list, ctx.query, 10)
    },
  },
  {
    method: 'GET',
    path: '/transactions/summary',
    handler: (ctx) => balances(ctx.db, requireUser(ctx).id),
  },
  {
    method: 'POST',
    path: '/payouts',
    handler: (ctx) => {
      const user = requireUser(ctx)
      if (!user.payoutAccount) fail(409, 'Add your bank details in Account before requesting a payout.', {}, 'no_payout_account')
      const amount = Math.round(Number(ctx.body.amount))
      const { available } = balances(ctx.db, user.id)
      if (!(amount >= FEES.payout.minimum)) fail(422, 'Please check the amount.', { amount: `The minimum payout is ${formatMoney(FEES.payout.minimum)}.` })
      if (amount > available) fail(422, 'Please check the amount.', { amount: `You can withdraw up to ${formatMoney(available)}.` })
      const txn = {
        id: nextId(ctx.db.transactions),
        userId: user.id,
        type: 'payout',
        direction: 'out',
        amount,
        description: `Payout to ${user.payoutAccount.bankName} •••• ${user.payoutAccount.last4}`,
        reference: `TXN-${code(8)}`,
        status: 'pending',
        createdAt: now(),
      }
      ctx.db.transactions.push(txn)
      return txn
    },
  },
]
