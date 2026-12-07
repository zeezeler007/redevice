# ReDevice data map

For every piece of information, this shows:
- **where it's entered** (screen and file)
- **which API field carries it**
- **which table and column it belongs in**

Field and table names follow the backend data model document. Columns marked 🆕 are additions described in [backend-changes-needed.md](backend-changes-needed.md).

---

## 1. Where the data lives today

**There is no server database yet.** The frontend runs a fake API inside the browser, which keeps its data in the browser's **localStorage** under the key `rd:mockdb`.

- Every browser has its own separate copy, starting from the demo data in `src/mocks/seed.js`.
- Nothing from testing ever reaches a server. **There are no real users or listings to migrate.**
- Once the frontend points at the Laravel API (`VITE_USE_MOCKS=false`), `rd:mockdb` is ignored and **MySQL is the only source of truth.**

The browser keeps three things itself, and that's fine:

| Key | What | Notes |
| --- | --- | --- |
| `rd:auth` (localStorage) | Sign-in token and a copy of the user | You issue the token |
| `rd:theme` (localStorage) | Light or dark mode | Never sent to the API |
| `rd:checkout` (sessionStorage) | Half-filled checkout form | Deleted after payment |

**To look at the fake data:** open DevTools → Application → Local Storage → `rd:mockdb`.

**To download it**, paste this into the Console:

```js
const a = document.createElement('a')
a.href = URL.createObjectURL(new Blob([localStorage.getItem('rd:mockdb')], { type: 'application/json' }))
a.download = 'redevice-mockdb.json'
a.click()
```

That file contains plain-text demo passwords. It's for a test server only, and it isn't in the API format: the fake database stores data in the app's own shape, and `src/services/wire/*.js` shows how each field maps.

---

## 2. Users and sellers → `users`

| Screen (file) | On screen | API field | Column |
| --- | --- | --- | --- |
| Create account (`pages/auth/RegisterPage.vue`) | Display name | `username` | `users.username` |
| | Email | `email` | `users.email` |
| | Password / Confirm | `password`, `password_confirmation` | `users.password` (hashed) |
| | "I agree to the Terms" | *(required to submit, not sent)* | 🆕 consider `terms_accepted_at` |
| Account → Profile (`pages/dashboard/AccountPage.vue`) | Display name, Phone, Location, Photo | `username`, `phone_number`, `location`, `avatar_url` | `users.username`, `users.phone_number`, 🆕 `location`, 🆕 `avatar_url` |
| Account → Email | Email address | `email` | `users.email` (back to unverified) |
| Account → Change password | Current, New, Confirm | `current_password`, `new_password`, `new_password_confirmation` | `users.password` |
| Account → Payout details | Bank, Account number → **Verify** → **Save** | `bank_code`, `account_number`, `action: verify\|save` | `users.bank_code`, `users.bank_account_number`, `users.bank_account_name` (from Paystack), 🆕 `bank_name`, 🆕 `paystack_recipient_code` |
| Account → Email notifications | Five switches | `order_updates`, `messages`, `price_drops`, `auction_alerts`, `marketing` | 🆕 `users.notification_prefs` (JSON) |

**Who sees what:**
- **Everyone:** `username`, `business_name`, `avatar_url`, `location`, `rating`, `sales_count`, `member_since`.
- **The user only:** email, phone, notification settings, and bank details, with the account number **masked** (`******4821`).
- **Never:** the password.

## 3. Saved addresses → 🆕 `user_addresses`

| Screen | API field | Column |
| --- | --- | --- |
| Checkout → "Use a new address" with "Save this address" ticked (`pages/checkout/CheckoutPage.vue`) | `delivery_address.{full_name, phone_number, line1, line2, city, state}` + `save_address: true` | one row in `user_addresses` |

Your `users.address` column can keep the default address as text. The frontend uses the list from `GET /api/users/addresses.php`.

## 4. Listings (everything a seller fills in) → `listings` + `listing_images`

Create listing is a five-step form. Edit listing uses the same fields. The request body is built in `src/components/listing-form/listingForm.js` → `toPayload()` and translated by `src/services/wire/listings.js` → `encodeListingInput()`.

| Step (file) | On screen | API field | Column |
| --- | --- | --- | --- |
| 1 Device (`components/listing-form/DeviceSection.vue`) | Phone / Tablet / Laptop | `device_type` | `listings.device_type` |
| | Brand | `brand` ("Apple") | `listings.brand` |
| | Model | `model` | `listings.model` |
| | Storage | `storage` | `listings.storage` |
| | RAM (tablets, laptops) | `ram` | `listings.ram` |
| | Colour | `colour` | 🆕 `listings.colour` |
| | IMEI (phones required, tablets optional, laptops none) | `imei` | 🆕 `listings.imei` (**private**), 🆕 `imei_masked`, 🆕 `imei_status`, 🆕 `imei_checked_at` |
| 2 Condition (`ConditionSection.vue`) | Grade A–D / For parts | `condition_tier` | `listings.condition_tier` (values `A`,`B`,`C`,`D`,`PARTS`) |
| | Battery health % | `battery_health` (`null` = unknown) | `listings.battery_health` |
| | Network lock (not for laptops) | `network_lock` | 🆕 `listings.network_lock` |
| | Faults checklist | `flaws_json` (array of names) | `listings.flaws_json` |
| | Description | `description` | `listings.description` |
| 3 Photos (`PhotosSection.vue`) | Up to 8 photos, the first is the cover | each uploaded to `POST /api/uploads/create.php`, then `image_urls` | `listing_images` (one row each, `is_primary` on the first) |
| 4 Pricing (`PricingSection.vue`) | Buy now / Auction | `listing_type` | 🆕 `listings.listing_type` |
| | Price | `price` | `listings.price` |
| | Starting bid, auction length | `start_price`, `duration_days` | 🆕 `auction_start_price`, 🆕 `auction_ends_at` (= now + days) |
| 5 Review (`pages/dashboard/CreateListingPage.vue`) | Publish / Save as draft | `status: active \| draft` | `listings.status` |

Set by the server: `id`, `seller_id`, `title`, `imei_masked`, `imei_status`, `views`, `saves_count`, `created_at`, and the auction counters (`auction_current_bid`, `auction_bid_count`, `auction_high_bidder_id`).

**How listing data is used:**
- Search filters use `device_type`, `brand`, `model`, `storage`, `condition_tier`, `price`, `listing_type`, `flaws_json` and `network_lock`. Index them.
- The full IMEI is only for blacklist checks, duplicate detection and IMEI search on the server.

## 5. Bids → 🆕 `bids`

| Screen | API field | Table |
| --- | --- | --- |
| Listing page → "Place bid" (`pages/public/ListingPage.vue`) | `listing_id`, `amount` | one row per bid; update the `listings.auction_*` counters |

## 6. Saved listings → 🆕 `saved_listings`

| Screen | API field | Table |
| --- | --- | --- |
| Heart button on cards and listing pages | `listing_id` (`save.php` / `unsave.php`) | one row per (user, listing); keep `listings.saves_count` in step |

## 7. Orders → `orders` + 🆕 `order_events`

| Screen (file) | On screen | API field | Column |
| --- | --- | --- | --- |
| Checkout (`pages/checkout/CheckoutPage.vue`) | (listing in URL) | `listing_id` | `orders.listing_id` |
| | Delivery method | `delivery_method` | 🆕 `orders.delivery_method` |
| | Full name, Phone, Address, City, State | `delivery_address.*` | 🆕 `orders.delivery_address` (JSON copy) |
| | *(delivery price shown)* | `delivery_fee` | `orders.delivery_fee` (recalculated on the server) |
| Order page, seller: "Mark as shipped" (`pages/dashboard/OrderDetailPage.vue`) | Courier, Tracking number | `shipping_partner`, `waybill_number` | `orders.shipping_partner`, `orders.waybill_number` |
| Order page, buyer: Confirm delivery / Accept | – | `order_id` | `orders.status`, `orders.inspection_expires_at` |

Set by the server:
- `buyer_id`, 🆕 `seller_id`
- 🆕 `item_amount`, 🆕 `buyer_fee`, 🆕 `seller_fee`, and `total_amount`
- `paystack_reference`, `status` and `shipping_status`
- 🆕 `listing_snapshot` (a copy of the listing at purchase)
- one 🆕 `order_events` row per status change

## 8. Payments → 🆕 `payments`

The Paystack reference, amount in kobo, status and raw Paystack payload, for each payment attempt. They're written by `initialize.php`, `verify.php` and the webhook.

## 9. Money history → `transactions`

Users don't type these, except **Request payout** (`pages/dashboard/TransactionsPage.vue`), which sends `amount` to `payout.php`. The server writes the rows; the rules are in [backend-changes-needed.md](backend-changes-needed.md) §1. Each row needs 🆕 `user_id`, 🆕 `direction` and 🆕 `description`.

## 10. Disputes → `disputes` + 🆕 `dispute_messages`

| Screen (file) | On screen | API field | Column |
| --- | --- | --- | --- |
| Open a dispute (`pages/dashboard/NewDisputePage.vue`) | What went wrong | `reason_code` | 🆕 `disputes.reason_code` |
| | Describe the problem | `reason` | `disputes.reason` |
| | Evidence photos (uploaded first) | `evidence_url` + `evidence_urls` | `disputes.evidence_url`, 🆕 `evidence_urls` |
| | Outcome wanted | `desired_outcome` | 🆕 `disputes.desired_outcome` |
| Dispute page reply box (`pages/dashboard/DisputePage.vue`) | Message, photos | `body`, `attachments` | 🆕 `dispute_messages` |
| Admin tool | Decision, notes, refund | – | `disputes.status`, `admin_notes`, 🆕 `refund_amount`, 🆕 `resolved_at` |

## 11. Messages between buyers and sellers → 🆕 `conversations`, `conversation_messages`, `conversation_reports`

| Screen (file) | On screen | API field | Table |
| --- | --- | --- | --- |
| "Ask the seller a question" (`pages/public/ListingPage.vue`) | – | `listing_id` (`messages/start.php`) | one `conversations` row per (listing, buyer) |
| "Message seller / buyer" (`pages/dashboard/OrderDetailPage.vue`) | – | `order_id` | sets `conversations.order_id` |
| Message box (`components/messages/ConversationThread.vue`) | Text, photos | `body`, `attachments` | `conversation_messages` (stored **already masked** before payment) |
| Flag icon | Reason, details | `reason`, `details` | `conversation_reports` |
| Block icon | – | `conversation_id` | `conversations.blocked_by_buyer` / `blocked_by_seller` |
| Opening a chat | – | `conversation_id` (`read.php`) | `conversations.buyer_last_read_at` / `seller_last_read_at` |

## 12. Support tickets → 🆕 `support_tickets`

| Screen | API field | Column |
| --- | --- | --- |
| Support form (`pages/public/SupportPage.vue`) | `name`, `email`, `topic`, `order_id` (typed as RD-00012, sent as 12), `message`, `attachment_url` | one row, with a `ticket_number` returned to the user |

## 13. Uploaded files

Every photo (listing photos, dispute evidence, message attachments, avatars, support attachments) goes to `POST /api/uploads/create.php` as `multipart/form-data` with the field `file`. You return `{ id, url }`, and the URL is what's saved in the other records. Store files in `storage/app/public` (with `php artisan storage:link`) or on S3 or Cloudinary.

---

## 14. Fixed lists the API validates against

These live in the frontend code. Copy them into Laravel (config or seeders) and keep them in sync:

| List | File |
| --- | --- |
| Device types, brands and models per type, storage, RAM, colours, faults, network locks, rules per device type | `src/config/catalog.js` |
| Grades and descriptions | `src/config/grades.js` |
| Fees, delivery prices, payout minimum, inspection hours (**placeholders**) | `src/config/fees.js` |
| Auction lengths and bid increments | `src/config/auctions.js` |
| Dispute reasons and outcomes | `src/config/disputes.js` |
| Support topics | `src/config/support.js` |
| Nigerian states, couriers | `src/config/locations.js` |
| Banks (mock list with Paystack codes) | `src/mocks/data/pricing.js`. Use Paystack's **List Banks** for real. |
