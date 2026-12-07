// Every mock route. Each one matches an endpoint in docs/api-contract.md
// (except the few marked MOCK ONLY).
import auth from './auth'
import listings from './listings'
import search from './search'
import orders from './orders'
import payments from './payments'
import transactions from './transactions'
import disputes from './disputes'
import account from './account'
import support from './support'
import priceGuide from './priceGuide'
import uploads from './uploads'
import messages from './messages'

export default [
  ...auth,
  ...listings,
  ...search,
  ...orders,
  ...payments,
  ...transactions,
  ...disputes,
  ...account,
  ...support,
  ...priceGuide,
  ...uploads,
  ...messages,
]
