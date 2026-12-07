# Connecting the Laravel backend to the ReDevice frontend

A plain-language guide for the backend developer. The frontend is finished and currently talks to a **fake API that runs inside the browser**. This guide explains how to swap in the real Laravel API.

Read these too:
- **[backend-changes-needed.md](backend-changes-needed.md)**: what to add to your data model (with Laravel migrations). **Start here.**
- **[api-contract.md](api-contract.md)**: every endpoint, request and response.
- **[data-map.md](data-map.md)**: where each piece of data is entered on screen, and which field and table it lands in.

---

## 1. The big picture

```
Screen ──▶ service function ──▶ http.js ──┬──▶ fake API in the browser (src/mocks/)   ← today
          (src/services/*.js)              └──▶ your Laravel API (VITE_API_URL)        ← when ready
```

- The frontend was adapted to **your** data model document:
  - your URL style (`/api/listings/get.php`)
  - your envelope (`{ "status": "success", "data": … }`)
  - your field names (`condition_tier`, `flaws_json`, `waybill_number`, `paystack_reference`, …)
  - your status names (`payment_secured`, `in_transit`, `seller_payout`, …)
  - integer ids, tablets and laptops, and the 24-hour inspection window
- The fake API answers in exactly that format, so if your API returns what it returns, nothing in the frontend changes.
- Every URL is in one file: **`src/services/endpoints.js`**. If your Laravel routes differ (for example no `.php`), we change only that file.
- Translations between your fields and the screens are in **`src/services/wire/*.js`**, one file per entity. If you rename a field, it's a one-line change there.

**Tip:** the fake API is readable reference code:
- `src/mocks/gateway.js` is the "front door". It shows the exact request and response of every endpoint in your format.
- `src/mocks/handlers/*.js` hold the business rules: who can do what, when, and what changes in the database.

---

## 2. Switching the frontend to your API

In the frontend's `.env`:

```bash
VITE_USE_MOCKS=false
VITE_API_URL=http://YOUR_VPS_IP/redevice/backend   # the frontend appends /api/listings/get.php etc.
```

Then rebuild (`npm run build`) or restart the dev server (`npm run dev`, which runs on `http://localhost:5173`).

**Laravel setup:**

| Setting | What to do |
| --- | --- |
| `config/cors.php` | Allow the frontend's origin (and `http://localhost:5173` in development). Allow `Authorization` and `Content-Type`, and `GET` and `POST`. |
| Auth | Laravel Sanctum personal access tokens. The frontend sends `Authorization: Bearer <token>`. |
| Errors | Make API errors return the envelope `{ "status": "error", "message", "errors" }`. Laravel's validation exception already returns `errors` in the right shape; wrap it with `status` and `message`. |

---

## 3. Ground rules

These are in detail in the contract §1. In short:
- **Success:** `{ "status": "success", "message"?: "…", "data": … }`. Lists add `count` and `meta: { total, page, per_page, last_page }`.
- **Errors:** the right HTTP status plus `{ "status": "error", "message", "errors": { "field": ["…"] }, "code"? }`.
- **401 signs the user out**, so only use it for real session problems.
- **Ids are integers. Money is Naira** (decimals are fine). Brands are names (`"Apple"`).
- **Never trust `user_id` or `buyer_id` from the body.** Use the token's user.

---

## 4. How sign-in works

1. Register or login returns `{ user, token }`. The frontend stores both and sends the token on every request.
2. On page load it calls `GET /api/auth/me.php`. A 401 signs the user out.
3. Email links must open the **frontend**:
   - `https://<site>/verify-email?token=…`, which calls `verify-email.php`
   - `https://<site>/reset-password?token=…`, which calls `validate-reset-token.php` and then `reset-password.php`
4. After a password reset, revoke all of that user's tokens.

---

## 5. How the money moves (escrow), in your status names

```
pending ──pay──▶ payment_secured ──ship──▶ in_transit ──confirm──▶ delivered ──accept (or 24h passes)──▶ accepted ──▶ completed
                                                        dispute from payment_secured / in_transit / delivered ──▶ disputed ──▶ refunded | completed
```

| Step | Who | Endpoint | Backend does |
| --- | --- | --- | --- |
| Checkout | Buyer | `transactions/initialize.php` | Create a pending order, calculate the fees, initialise Paystack |
| Pay | Buyer | `transactions/verify.php` + webhook | Order → `payment_secured`, listing → `sold`, buyer `escrow_deposit` |
| Ship | Seller | `orders/ship.php` | Save `shipping_partner` and `waybill_number` → `in_transit` |
| Confirm delivery | Buyer | `orders/confirm-delivery.php` | → `delivered`, `inspection_expires_at = now + 24h` |
| Accept | Buyer, or the scheduler after 24h | `orders/accept.php` | → `accepted` → `completed`; seller `escrow_release` (in) and `platform_commission` (out); `sales_count + 1` |
| Dispute | Buyer | `disputes/create.php` | → `disputed`; money stays frozen |
| Resolve | Staff | admin tool | `resolved_refund` / `resolved_payout` / `resolved_partial`, with matching transactions |
| Payout | Seller | `transactions/payout.php` | `seller_payout` pending, sent with Paystack Transfers |

Fees are **placeholders** in `src/config/fees.js`:
- 6% selling fee (minimum ₦500)
- buyer protection of 1.5% + ₦100, capped at ₦2,500
- delivery ₦3,500 standard, ₦6,500 express, pickup free

Calculate them on the server and keep both in sync.

---

## 6. Paystack

1. `initialize.php` calls Paystack **Initialize Transaction** (amount in **kobo** = Naira × 100). It returns `authorization_url`, **`access_code`**, `reference`, `total_amount`, `order_id` and `email`.
2. The frontend opens Paystack's **inline popup** with the `access_code`. Search the frontend for `TODO(paystack)`: `src/services/paymentService.js` and `src/pages/checkout/CheckoutPage.vue`. In mock mode a simulated popup is used instead.
3. When the popup closes, the frontend calls `verify.php`. You call Paystack **Verify Transaction** and return `{ payment_status, order }`.
4. Also handle the **`charge.success` webhook** (check the signature), in case the browser closes before step 3.
5. **Payouts:**
   - `update-bank.php` with `action: "verify"` uses **Resolve Account Number**.
   - `action: "save"` creates a **Transfer Recipient** and stores its code.
   - `payout.php` sends a **Transfer**.
   - Webhooks mark the payout success or failed.

Keep the secret key on the server only. The frontend only needs the public key.

---

## 7. Build order

The checklist is in [backend-changes-needed.md](backend-changes-needed.md) §3. In short: auth → listings + uploads → checkout/orders/Paystack → money → account → disputes → messages → support. After each stage, switch the frontend to your API and click through that part of the app.

---

## 8. Testing against the frontend

1. Set `VITE_USE_MOCKS=false` and point `VITE_API_URL` at your server.
2. Create a buyer and a seller account.
3. Walk through:
   - **Buyer:** register → verify email → search (try the Phones / Tablets / Laptops filters) → open a listing → *Ask the seller a question* → *Buy now* → checkout → pay → *Order placed* → confirm delivery → accept.
   - **Seller:** create a phone listing (IMEI check), a laptop listing (no IMEI), save a draft, publish → ship an order → add bank details (verify, then save) → request a payout → reply to messages.
   - **Problems:** open a dispute → message → resolve it in the admin tool → see the refund in Transactions.
   - **Errors:** wrong password, a duplicate email, an IMEI ending in `0000` in your test data, buying a sold item. Each should show a clear message.
4. Keep the browser's **Network** tab open. Responses should match the contract, and errors the envelope.
5. To compare, set `VITE_USE_MOCKS=true` and repeat. That's how the screens are meant to behave.

---

## 9. Where to look in the frontend

| You want to know… | Look at |
| --- | --- |
| Every URL | `src/services/endpoints.js` |
| How a request is sent, the envelope, errors | `src/services/http.js` |
| Field mapping between the API and the screens | `src/services/wire/*.js` |
| Exact request and response per endpoint | `src/mocks/gateway.js` |
| Business rules (permissions, states, money) | `src/mocks/handlers/*.js` |
| Contact masking rules in messages | `src/mocks/handlers/messages.js` |
| Fees, delivery prices, inspection window | `src/config/fees.js` |
| Device types, brands, models, faults, RAM and storage options | `src/config/catalog.js` |
| Grades and what they mean | `src/config/grades.js` |
| Demo data the fake API starts with | `src/mocks/seed.js` |
