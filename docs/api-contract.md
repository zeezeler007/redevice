# ReDevice API contract (Laravel + MySQL)

Every endpoint the ReDevice frontend calls, in the backend's own style: `/api/<resource>/<action>.php`, the `{ "status", "message", "data" }` envelope, snake_case fields and integer ids.

The frontend already works end to end against a mock that answers **exactly** like this (`src/mocks/gateway.js`), so anything built to this contract plugs straight in.

| Mark | Meaning |
| --- | --- |
| ✅ | Already in the backend data model document, unchanged |
| ⚠️ | In the backend document but needs a change |
| 🆕 | New: please create |

What to add to the database is in **[backend-changes-needed.md](backend-changes-needed.md)**.

All URLs live in one frontend file, `src/services/endpoints.js`. If the Laravel routes end up different (for example `/api/listings` instead of `/api/listings/get.php`), tell us and we change that file only.

---

## 1. Conventions

### Base URL and auth

- **Base URL:** the frontend calls `VITE_API_URL` + path, for example `https://api.redevice.ng` + `/api/listings/get.php`.
- **Auth:** after login the frontend sends `Authorization: Bearer <token>` on every request (Laravel Sanctum personal access tokens work well). Endpoints marked 🔒 need it.
- **`user_id` and `buyer_id`:** the backend document sends these in some request bodies, and the frontend does too where the document shows them (`update-bank.php`, `initialize.php`). ⚠️ **Always take the user from the token and ignore or check the body value.** Otherwise anyone can act as anyone by changing the id.

### Data format

| Topic | Rule |
| --- | --- |
| Ids | Integers. |
| Money | Naira amounts. MySQL `DECIMAL(12,2)` is fine; the frontend accepts `450000` or `"450000.00"`. Convert to kobo (× 100) only for Paystack. |
| Dates | ISO 8601 (`2026-11-04T10:22:00.000000Z`, Laravel's default). Filters use `YYYY-MM-DD`. |
| Brands | Display names: `"Apple"`, `"Samsung"`, `"HP"`. |
| Lists in query strings | Comma-separated: `?condition=A,B&brand=Apple,Samsung`. |

### Responses

**Success:**

```json
{ "status": "success", "message": "Optional text", "data": { } }
```

**Paginated lists** add `count` (items on this page) and `meta`:

```json
{
  "status": "success",
  "count": 12,
  "data": [ ... ],
  "meta": { "total": 42, "page": 1, "per_page": 12, "last_page": 4 }
}
```

Query: `?page=1&per_page=12` (max 48). Laravel's `current_page` is also accepted in place of `page`.

### Errors

Use the right HTTP status, with this body:

```json
{
  "status": "error",
  "message": "Please check the highlighted fields.",
  "errors": { "condition_tier": ["Choose a grade."], "delivery_address.city": ["Enter the city."] },
  "code": "optional_machine_code"
}
```

- `errors` is exactly what Laravel's validator returns (field → array of messages). The frontend shows the first message under the matching form field.
- `message` is shown to the user, so write it in plain English.
- `code` is optional. The frontend reacts to these codes:
  `invalid_credentials`, `token_expired`, `token_invalid`, `already_verified`, `rate_limited`, `listing_locked`, `listing_unavailable`, `auction_ended`, `invalid_status`, `already_paid`, `no_payout_account`, `dispute_exists`, `dispute_closed`, `orders_in_progress`, `own_listing`, `order_unpaid`, `conversation_blocked`.

| HTTP status | Use for |
| --- | --- |
| 401 | Missing or invalid token. **The frontend signs the user out on any 401.** |
| 403 | Not allowed (not your order or listing) |
| 404 | Not found |
| 409 | Wrong state (already sold, already disputed, locked) |
| 410 | Expired email or reset link |
| 422 | Validation (`errors`) |
| 429 | Rate limited |
| 500 | Server error |

---

## 2. Value lists (enums)

| Field | Values |
| --- | --- |
| `device_type` | `phone`, `tablet`, `laptop` |
| `condition_tier` ⚠️ | `A`, `B`, `C`, `D`, `PARTS`. ReDevice keeps its own grades, which replace `Brand New / Like New / Good / Fair`. Meanings: A = like new, B = light wear, C = heavy wear, D = damaged but works, PARTS = for parts/repair. |
| `network_lock` | `unlocked`, `carrier`, `locked`, or `null` for laptops |
| `imei_status` | `clean`, `blacklisted`, `pending`, `not_applicable` (laptops) |
| `listing_type` | `buy_now`, `auction` |
| listing `status` ⚠️ | `active`, `inactive` (paused), `sold`, `reserved`, plus 🆕 `draft` and 🆕 `ended` (auction finished) |
| order `status` ⚠️ | `pending`, `payment_secured`, `in_transit`, `delivered`, `completed`, `disputed`, `refunded`, plus 🆕 `accepted` (buyer accepted, just before funds release) and 🆕 `cancelled` (unpaid order cancelled) |
| `shipping_status` ✅ | `pending_dropoff`, `in_transit`, `delivered` |
| transaction `type` ⚠️ | `escrow_deposit`, `platform_commission`, `seller_payout`, `refund`, plus 🆕 `escrow_release` (sale credited to the seller's balance) |
| transaction `status` ✅ | `pending`, `success`, `failed` |
| dispute `status` ⚠️ | `open`, `resolved_refund`, `resolved_payout`, plus 🆕 `under_review`, 🆕 `resolved_partial`, 🆕 `closed` |
| `reason_code` 🆕 | `not_as_described`, `not_received`, `damaged_in_transit`, `wrong_item`, `other` |
| `desired_outcome` 🆕 | `refund`, `return`, `partial_refund` |
| `delivery_method` 🆕 | `standard`, `express`, `pickup` |
| `role` ✅ | `user`, `seller`, `admin`. Any user can list devices; you may switch them to `seller` on their first listing. |

---

## 3. Objects

### User (signed-in user: `auth/me.php`, login, register, profile updates)

```json
{
  "id": 2,
  "username": "Tunde Bakare",
  "business_name": null,
  "email": "seller@demo.com",
  "role": "user",
  "phone_number": "+234 809 555 0177",
  "address": "14 Admiralty Way, Lagos, Lagos",
  "location": "Ikeja, Lagos",
  "avatar_url": "",
  "is_verified": 1,
  "rating": 4.8,
  "sales_count": 38,
  "member_since": "2024-10-05T09:00:00.000000Z",
  "bank_name": "Guaranty Trust Bank",
  "bank_code": "058",
  "bank_account_name": "TUNDE BAKARE",
  "bank_account_number": "******4821",
  "notification_prefs": { "order_updates": true, "messages": true, "price_drops": false, "auction_alerts": true, "marketing": false }
}
```

- ✅ From the backend document: `id`, `username`, `email`, `role`, `business_name`, `phone_number`, `address`, `bank_code`, `bank_account_name`, `is_verified`.
- ⚠️ `bank_account_number` must be **masked** in every response (only the last 4 digits visible).
- 🆕 New fields: `location`, `avatar_url`, `rating`, `sales_count`, `member_since` (use `created_at`), `bank_name`, `notification_prefs`.
- The frontend shows `business_name` when it's set, otherwise `username`.

### Public user (embedded as `seller`, `buyer` or `other_user`)

`{ id, username, business_name, avatar_url, location, rating, sales_count, member_since }`. Never include email, phone or bank details.

### Listing

```json
{
  "id": 45,
  "seller_id": 5,
  "seller": { "...public user": "" },
  "title": "MacBook Air M2 8GB/256GB – Silver",
  "device_type": "laptop",
  "brand": "Apple",
  "model": "MacBook Air M2",
  "storage": "256GB",
  "ram": "8GB",
  "colour": "Silver",
  "condition_tier": "A",
  "price": 1264000,
  "battery_health": 95,
  "network_lock": null,
  "imei_masked": null,
  "imei_status": "not_applicable",
  "imei_checked_at": null,
  "flaws_json": [],
  "description": "Excellent condition…",
  "primary_image_url": "https://…/uploads/abc.jpg",
  "images": [{ "id": 1, "image_url": "https://…", "is_primary": 1 }],
  "listing_type": "buy_now",
  "auction": null,
  "status": "active",
  "views": 812,
  "saves_count": 21,
  "is_saved": false,
  "is_owner": false,
  "created_at": "…"
}
```

**Fields:**
- ✅ From the backend document: `id`, `seller_id`, `title`, `device_type`, `brand`, `model`, `storage`, `ram`, `price`, `battery_health`, `description`, `flaws_json` (array of fault names), `status`, `primary_image_url`, and the `listing_images` rows as `images`.
- ⚠️ `condition_tier` uses the grade values above.
- 🆕 New: `colour`, `network_lock`, `imei_masked`, `imei_status`, `imei_checked_at`, `listing_type`, `auction`, `views`, `saves_count`, `is_saved`, `is_owner`, `seller`.

**Rules:**
- `images` is only needed on the detail endpoint. List endpoints can return just `primary_image_url`.
- `imei_masked` is the first 2 and last 4 digits, e.g. `35•••••••••4821`. **Never return the full IMEI.**
- `auction` is either `null` or `{ "start_price", "current_bid", "bid_count", "ends_at", "high_bidder_id" }`. For auctions, `price` mirrors `current_bid` (or `start_price` when there are no bids).
- `is_saved` and `is_owner` are for the signed-in viewer (`false` when signed out).
- `title` is built by the server: `"<model> <storage> – <colour>"`, or `"<model> <ram>/<storage> – <colour>"` for laptops.

### Order

```json
{
  "id": 3,
  "listing_id": 10,
  "listing": { "title": "…", "device_type": "phone", "brand": "Google", "model": "Pixel 8", "storage": "128GB", "ram": null, "colour": "White", "condition_tier": "B", "primary_image_url": "…" },
  "buyer_id": 1,
  "seller_id": 2,
  "buyer": { "...public user": "" },
  "seller": { "...public user": "" },
  "viewer_role": "seller",
  "item_amount": 532000,
  "buyer_fee": 2500,
  "seller_fee": 31920,
  "delivery_fee": 3500,
  "total_amount": 538000,
  "delivery_method": "standard",
  "delivery_address": { "full_name": "Ada Okafor", "phone_number": "+234…", "line1": "14 Admiralty Way", "line2": "Lekki Phase 1", "city": "Lagos", "state": "Lagos" },
  "shipping_partner": "GIG Logistics",
  "waybill_number": "GIG48214300",
  "shipping_status": "in_transit",
  "paystack_reference": "PSK_…",
  "status": "in_transit",
  "inspection_expires_at": null,
  "dispute_id": null,
  "events": [{ "status": "payment_secured", "note": null, "created_at": "…" }],
  "created_at": "…"
}
```

**Fields:**
- ✅ From the backend document: `id`, `buyer_id`, `listing_id`, `delivery_fee`, `paystack_reference`, `status`, `shipping_partner`, `waybill_number`, `shipping_status`, `inspection_expires_at`.
- ⚠️ `total_amount` = `item_amount + buyer_fee + delivery_fee`. ReDevice charges the buyer a protection fee (placeholder: 1.5% + ₦100, capped at ₦2,500).
- 🆕 New: `seller_id`, `item_amount`, `buyer_fee`, `seller_fee`, `delivery_method`, `delivery_address`, `dispute_id`, `viewer_role`, `listing` (a snapshot copied at purchase), `buyer`, `seller`, and `events` (one row per status change; the progress bar is drawn from it).

**Rules:**
- `inspection_expires_at` = delivery time + **24 hours**. Set it when the order becomes `delivered`.

### Transaction

`{ id, user_id, order_id, type, direction, amount, reference, description, status, created_at }`

- ✅ From the backend document: `id`, `order_id`, `type`, `amount`, `reference`, `status`.
- 🆕 New: `user_id` (whose money history it belongs to), `direction` (`in`/`out`), `description`, `created_at`.
- `order_id` is nullable, because payouts have no order.

### Dispute

```json
{
  "id": 1,
  "order_id": 4,
  "order": { "id": 4, "total_amount": 618000, "item_amount": 612000, "status": "disputed", "listing": { "title": "…", "condition_tier": "B", "primary_image_url": "…" } },
  "raised_by": 1,
  "viewer_role": "buyer",
  "reason_code": "not_as_described",
  "reason": "The battery shows 79% not 88%…",
  "desired_outcome": "partial_refund",
  "evidence_url": "https://…",
  "evidence_urls": ["https://…"],
  "status": "open",
  "admin_notes": null,
  "refund_amount": null,
  "resolved_at": null,
  "messages": [{ "id": 1, "author_id": 1, "role": "buyer", "author_name": "Ada Okafor", "body": "…", "attachments": [], "created_at": "…" }],
  "events": [{ "status": "open", "created_at": "…" }],
  "conversation_id": null,
  "created_at": "…"
}
```

- ✅ From the backend document: `id`, `order_id`, `raised_by`, `reason` (the buyer's text), `evidence_url`, `status`, `admin_notes`.
- 🆕 New: `reason_code`, `desired_outcome`, `evidence_urls` (several photos; `evidence_url` stays as the first one), `refund_amount`, `resolved_at`, `messages` (message role `buyer`, `seller` or `admin`; `author_id` is `null` for admin), `events`, `conversation_id`, `viewer_role`, `order`.

### Conversation (buyer ↔ seller messages) 🆕

```json
{
  "id": 1,
  "listing": { "id": 1, "title": "…", "primary_image_url": "…", "price": 888000, "condition_tier": "B", "status": "active" },
  "order_id": null,
  "order": null,
  "viewer_role": "buyer",
  "other_user": { "...public user": "" },
  "contact_shared": false,
  "blocked_by_me": false,
  "blocked_by_them": false,
  "unread_count": 1,
  "last_message": { "body": "…", "sender_id": 2, "role": "seller", "created_at": "…", "attachments_count": 0 },
  "messages": [{ "id": 1, "sender_id": 1, "role": "buyer", "body": "…", "attachments": [], "masked": false, "created_at": "…" }],
  "created_at": "…",
  "updated_at": "…"
}
```

`messages` only appears on single-conversation responses.

---

## 4. Endpoints

### Auth 🆕 (none of these are in the backend document)

| Method · Path | Body / query | `data` returned |
| --- | --- | --- |
| POST `/api/auth/register.php` | `{ username, email, password, password_confirmation }` | `{ user, token }`. The user starts with `is_verified: 0`; send a verification email. |
| POST `/api/auth/login.php` | `{ email, password }` | `{ user, token }` · `401 invalid_credentials` |
| POST `/api/auth/logout.php` 🔒 | – | `null` (revoke the token) |
| GET `/api/auth/me.php` 🔒 | – | `user` |
| POST `/api/auth/verify-email.php` | `{ token, email? }` | `{ user }` · `410 token_expired` · `400 token_invalid` |
| POST `/api/auth/resend-verification.php` | `{ email }` | `{ sent_at, retry_after: 60 }` · `429 rate_limited` |
| POST `/api/auth/forgot-password.php` | `{ email }` | `null`. Always succeeds, so it doesn't reveal which emails exist. |
| GET `/api/auth/validate-reset-token.php` | `?token=` | `{ valid: true }` or `{ valid: false, reason: "expired" \| "invalid" }` |
| POST `/api/auth/reset-password.php` | `{ token, password, password_confirmation }` | `null`. Revoke all of the user's tokens. |

Email links must point to the frontend: `https://<site>/verify-email?token=…` and `https://<site>/reset-password?token=…`.

### Listings

| Method · Path | Body / query | `data` returned |
| --- | --- | --- |
| ⚠️ GET `/api/listings/get.php` | see the filters below | paginated listings (active only) |
| 🆕 GET `/api/listings/show.php` | `?id=` | listing with `images`; adds 1 to `views` |
| 🆕 GET `/api/listings/similar.php` | `?id=` | up to 8 listings |
| 🆕 POST `/api/listings/create.php` 🔒 | listing input | listing (201) |
| 🆕 POST `/api/listings/update.php` 🔒 | `{ id, …any listing input }` | listing |
| 🆕 POST `/api/listings/delete.php` 🔒 | `{ id }` | `null` · `409 listing_locked` if sold |
| 🆕 POST `/api/listings/bid.php` 🔒 | `{ listing_id, amount }` | listing · `422 errors.amount` · `409 auction_ended` · `403` on your own listing |
| 🆕 POST `/api/listings/save.php` 🔒 | `{ listing_id }` | `{ is_saved: true, saves_count }` |
| 🆕 POST `/api/listings/unsave.php` 🔒 | `{ listing_id }` | `{ is_saved: false, saves_count }` |
| 🆕 GET `/api/listings/mine.php` 🔒 | `?status=active,inactive&q=&page=&per_page=` | paginated listings, plus top-level `counts: { active, inactive, draft, sold, ended }` |
| 🆕 GET `/api/listings/saved.php` 🔒 | – | listings |
| 🆕 POST `/api/listings/check-imei.php` 🔒 | `{ imei }` | `{ imei_status, imei_masked, checked_at, message }` |
| 🆕 GET `/api/listings/suggestions.php` | `?q=` (2+ characters) | up to 8 × `{ type: "brand"\|"model", label, device_type, brand, model, count }` |
| 🆕 GET `/api/listings/price-estimate.php` | `?brand=Apple&model=…&condition=B&storage=128GB` | `{ brand, model, condition_tier, storage, low_price, median_price, high_price, sample_size, updated_at }` |

**Filters for `get.php`**, all optional. ⚠️ The backend document only shows `brand` and `condition`.

| Param | Example |
| --- | --- |
| `q` | `iphone cracked`. Matches title, model, description and faults. If it's 4 or more digits, also match the full IMEI on the server. |
| `device_type` | `phone,tablet` |
| `brand` | `Apple,Samsung` |
| `model` | `iPhone 13` |
| `storage` | `128GB,256GB` |
| `condition` | `A,B,PARTS` |
| `min_price`, `max_price` | `200000` |
| `listing_type` | `buy_now` or `auction` |
| `flaws` | `none` (no faults), `any` (has faults), or fault names |
| `network_lock` | `unlocked,carrier` |
| `sort` | `newest` (default), `price_asc`, `price_desc`, `ending_soon`, `best_deals` |
| `page`, `per_page` | |

**Listing input** for create and update:

```json
{
  "status": "active",
  "device_type": "phone",
  "brand": "Apple",
  "model": "iPhone 13",
  "storage": "128GB",
  "ram": null,
  "colour": "Blue",
  "condition_tier": "B",
  "battery_health": 86,
  "network_lock": "unlocked",
  "imei": "356789012341234",
  "flaws_json": [],
  "description": "…",
  "image_urls": ["https://…"],
  "listing_type": "buy_now",
  "price": 450000,
  "start_price": null,
  "duration_days": null
}
```

**Saving:**
- `status: "draft"` only requires `brand`.
- `"active"` publishes: validate everything and return `422` with these field names.
- The first entry in `image_urls` is the primary image.

**Rules by device type:**

| Device type | IMEI | `network_lock` | `ram` | Battery health |
| --- | --- | --- | --- | --- |
| Phone | Required (15 digits, not blacklisted) | Required | – | Required |
| Tablet | Optional (only if it takes a SIM) | Required | Required | Required |
| Laptop | Not sent | `null` | Required | Optional |

**Rules by listing type:**
- Buy now sends `price`.
- Auctions send `start_price` and `duration_days` (1, 3, 5 or 7).

**Locked listings:** reject edits with `409 listing_locked` on sold listings, and on auctions that already have bids.

### Orders

| Method · Path | Body / query | `data` returned |
| --- | --- | --- |
| 🆕 GET `/api/orders/get.php` 🔒 | `?role=buyer\|seller&status=payment_secured,in_transit&page=&per_page=` | paginated orders. Never list `pending` (unpaid) orders. |
| 🆕 GET `/api/orders/show.php` 🔒 | `?id=` | order · `403` unless you're the buyer or seller |
| 🆕 POST `/api/orders/ship.php` 🔒 | `{ order_id, shipping_partner, waybill_number }` | order (`payment_secured` → `in_transit`). Seller only. `waybill_number` has at least 6 characters. |
| 🆕 POST `/api/orders/confirm-delivery.php` 🔒 | `{ order_id }` | order (`in_transit` → `delivered`, sets `inspection_expires_at = now + 24h`). Buyer only. |
| 🆕 POST `/api/orders/accept.php` 🔒 | `{ order_id }` | order (→ `accepted` → `completed`). Buyer only. **Releases escrow:** add the seller's `escrow_release` and `platform_commission` transactions, and add 1 to `sales_count`. |
| 🆕 POST `/api/orders/cancel.php` 🔒 | `{ order_id }` | order (`pending` → `cancelled`) |

### Checkout and Paystack

| Method · Path | Body | `data` returned |
| --- | --- | --- |
| ⚠️ POST `/api/transactions/initialize.php` 🔒 | see below | `{ authorization_url, access_code, reference, total_amount, order_id, email }` |
| 🆕 POST `/api/transactions/verify.php` 🔒 | `{ reference }` | `{ payment_status: "success"\|"failed"\|"abandoned"\|"refunded", order }` |

**initialize.php** keeps the backend document's request and adds the delivery details:

```json
{
  "buyer_id": 5,
  "listing_id": 12,
  "delivery_fee": 3500,
  "delivery_method": "standard",
  "delivery_address": { "full_name": "…", "phone_number": "…", "line1": "…", "line2": "", "city": "Lagos", "state": "Lagos" },
  "save_address": true
}
```

What it must do:
1. Check the listing is `active`, buy-now, and not the buyer's own. Otherwise return `409 listing_unavailable` or `403`.
2. Validate the address (`422`, with errors like `delivery_address.city`). Pickup only needs `full_name` and `phone_number`.
3. **Recalculate `delivery_fee` and `buyer_fee` on the server.** Never trust the browser's numbers.
4. Create (or reuse) a `pending` order.
5. Call Paystack *Initialize Transaction* with `total_amount × 100` (kobo).
6. Return the response above. ⚠️ Please add `access_code`, which the frontend uses to open Paystack's **inline popup**, plus `order_id` and `email`. `authorization_url` stays for the redirect fallback.

**verify.php:**
- Calls Paystack *Verify Transaction*.
- On success: order → `payment_secured`, listing → `sold`, and add the buyer's `escrow_deposit` transaction.
- It must be safe to call twice.
- If the listing sold to someone else in the meantime: refund the charge and return `payment_status: "refunded"`.

**Webhook:** also handle Paystack's `charge.success` webhook (verify the signature) in case the browser closes before `verify.php`.

### Transactions and payouts 🆕

| Method · Path | Body / query | `data` returned |
| --- | --- | --- |
| GET `/api/transactions/get.php` 🔒 | `?type=seller_payout&from=2026-10-01&to=2026-11-04&page=&per_page=`. `per_page=all` returns everything (CSV export). | paginated transactions, newest first |
| GET `/api/transactions/summary.php` 🔒 | – | `{ available_balance, escrow_balance, total_earned }` |
| POST `/api/transactions/payout.php` 🔒 | `{ amount }` | the new `seller_payout` transaction, `pending` (201) |

**Balance formulas:**
- `total_earned` = successful `escrow_release` − successful `platform_commission`.
- `available_balance` = `total_earned` − every `seller_payout` that hasn't failed.
- `escrow_balance` = sum of (`item_amount − seller_fee`) over the seller's orders in `payment_secured`, `in_transit`, `delivered` or `disputed`.

**Payout rules:**
- `409 no_payout_account` if there's no bank saved.
- `422 errors.amount` if the amount is below ₦5,000 (placeholder) or above `available_balance`.
- Send the money with Paystack *Transfers* and update the status from the transfer webhook.

### Users and account

| Method · Path | Body / query | `data` returned |
| --- | --- | --- |
| ⚠️ POST `/api/users/update-bank.php` 🔒 | `{ user_id, action: "verify", account_number, bank_code }` | `{ account_name, account_number, bank_code }`, message `"Account resolved successfully."` (exactly as in the backend document) |
| ⚠️ POST `/api/users/update-bank.php` 🔒 | `{ user_id, action: "save", account_number, bank_code }` | `{ user }` (masked account number). Please define this `save` action. |
| 🆕 POST `/api/users/update-profile.php` 🔒 | any of `{ username, phone_number, location, avatar_url }` | user |
| 🆕 POST `/api/users/update-email.php` 🔒 | `{ email }` | user (`is_verified` back to 0, new link sent) |
| 🆕 POST `/api/users/change-password.php` 🔒 | `{ current_password, new_password, new_password_confirmation }` | `null` · `422 errors.current_password` |
| 🆕 POST `/api/users/update-notifications.php` 🔒 | any of `{ order_updates, messages, price_drops, auction_alerts, marketing }` | user |
| 🆕 GET `/api/users/addresses.php` 🔒 | – | `[{ id, label, full_name, phone_number, line1, line2, city, state }]` |
| 🆕 POST `/api/users/add-address.php` 🔒 | address | address (201) |
| 🆕 POST `/api/users/delete-address.php` 🔒 | `{ id }` | `null` |
| 🆕 POST `/api/users/delete-account.php` 🔒 | `{ password }` | `null` · `409 orders_in_progress` |
| 🆕 GET `/api/users/dashboard.php` 🔒 | – | see below |
| 🆕 GET `/api/banks/get.php` | – | `[{ name, code }]` from Paystack *List Banks* |

**Dashboard response:**

```json
{
  "stats": { "active_listings": 5, "pending_orders": 3, "in_escrow": 2686520, "available_for_payout": 1356400, "open_disputes": 1 },
  "recent_orders": [ "order", "…up to 4" ],
  "recent_transactions": [ "transaction", "…up to 5" ],
  "needs_action": [{ "type": "ship", "label": "Ship this order", "order_id": 3, "listing_id": null, "conversation_id": null, "title": "Pixel 8 128GB – White", "created_at": "…" }]
}
```

`needs_action.type` is one of:
- `ship`: seller, order `payment_secured`
- `accept`: buyer, order `delivered`
- `confirm`: buyer, order `in_transit`
- `draft`: an unfinished listing
- `message`: a conversation with unread messages

### Disputes

| Method · Path | Body / query | `data` returned |
| --- | --- | --- |
| 🆕 GET `/api/disputes/get.php` 🔒 | `?status=` | disputes where the viewer is the buyer or seller |
| 🆕 GET `/api/disputes/show.php` 🔒 | `?id=` | dispute |
| ⚠️ POST `/api/disputes/create.php` 🔒 | `{ order_id, reason_code, reason, desired_outcome, evidence_url, evidence_urls }` | dispute (201). The order becomes `disputed`. Buyer only, while the order is `payment_secured`, `in_transit` or `delivered`. `reason` needs at least 20 characters. `409 dispute_exists`. |
| 🆕 POST `/api/disputes/reply.php` 🔒 | `{ dispute_id, body, attachments }` | message (201) · `409 dispute_closed` |

Staff resolve disputes in the admin tool. That sets the status (`resolved_refund`, `resolved_payout` or `resolved_partial`), `refund_amount`, `admin_notes` and `resolved_at`, and adds an `admin` message.

### Messages 🆕

| Method · Path | Body / query | `data` returned |
| --- | --- | --- |
| GET `/api/messages/conversations.php` 🔒 | `?order_id=` (optional) | conversations without `messages`, newest activity first |
| GET `/api/messages/unread-count.php` 🔒 | – | `{ unread_count }` |
| POST `/api/messages/start.php` 🔒 | `{ listing_id }` **or** `{ order_id }` | conversation (existing or new) · `403 own_listing` · `409 order_unpaid` |
| GET `/api/messages/show.php` 🔒 | `?id=` | conversation with `messages` |
| POST `/api/messages/send.php` 🔒 | `{ conversation_id, body, attachments }` | message (201) · `409 conversation_blocked` |
| POST `/api/messages/read.php` 🔒 | `{ conversation_id }` | `null` |
| POST `/api/messages/report.php` 🔒 | `{ conversation_id, reason: scam\|off_platform\|abusive\|spam\|other, details }` | `null` |
| POST `/api/messages/block.php` and `unblock.php` 🔒 | `{ conversation_id }` | conversation |

**Rules:**
- **One conversation per listing per buyer.** When that buyer pays for the listing, set `order_id` on the same conversation and add a `system` message.
- **Mask contact details on the server, before saving.** Until the order is paid, replace phone numbers, emails and links with `[contact hidden]` and set `masked: true`. The reference rules are in `src/mocks/handlers/messages.js` → `maskContactDetails`.
- **Polling:** the frontend checks `unread-count.php` every 20 seconds and `show.php` every 10 seconds while a chat is open. Keep both fast.

### Support and uploads 🆕

| Method · Path | Body | `data` returned |
| --- | --- | --- |
| POST `/api/support/create-ticket.php` | `{ name, email, topic, order_id, message, attachment_url }` | `{ ticket_number, created_at, expected_response }` (201). The token is optional. |
| POST `/api/uploads/create.php` 🔒 | `multipart/form-data` with field `file` (image, max 10MB) | `{ id, url }` (201). Strip EXIF location data. |

The frontend uploads each photo first, then sends the returned URLs (`image_urls`, `evidence_urls`, `attachments`, `avatar_url`, `attachment_url`).

---

## 5. Mock-only endpoints (don't build these)

| Path | Simulates |
| --- | --- |
| POST `/api/transactions/mock-complete.php` | The Paystack popup's result |
| POST `/api/disputes/mock-resolve.php` | An admin resolving a dispute |
