# What the backend needs to add

This compares the backend data model document (users, listings, listing_images, orders, transactions, disputes) with what the finished ReDevice frontend uses.

The frontend has been **changed to match the backend document** wherever the two overlap:
- the same endpoint style (`/api/…/….php`) and the same `{ status, message, data }` envelope
- the same field names (`condition_tier`, `flaws_json`, `waybill_number`, `paystack_reference`, …) and the same status names (`payment_secured`, `in_transit`, `seller_payout`, …)
- integer ids
- tablets and laptops (`device_type`, `ram`)
- the 24-hour inspection window (`inspection_expires_at`)

Everything below is what the frontend **also** needs that isn't in the backend document yet. Nothing has been removed from the frontend; these are additions.

The exact requests and responses are in **[api-contract.md](api-contract.md)**. Database code is written as **Laravel migrations for MySQL**.

---

## Decisions already made with the product owner

| Topic | Decision |
| --- | --- |
| Device types | Phones, tablets and laptops, as in the backend document (`device_type`, `ram`). |
| Inspection window | **24 hours** after delivery, as in the backend document. When it passes with no accept or dispute, the order is accepted automatically and the seller is paid. |
| Condition grades | ReDevice keeps its own grades, **A, B, C, D, PARTS**, stored in `condition_tier` (instead of Brand New / Like New / Good / Fair). Damaged and for-parts devices are a core part of the product. |
| Paystack | The frontend opens Paystack's **inline popup** on the checkout page, so `initialize.php` must also return `access_code`. `authorization_url` stays as a fallback. |

---

## 1. Changes to existing tables

### `users`

| Change | Column | Why |
| --- | --- | --- |
| Add | `password` (hashed), `remember_token` | Login (Laravel's default users table already has these) |
| Add | `email_verified_at` (or keep using `is_verified`) | Email verification flow |
| Add | `location` string nullable | Shown on listings ("Ikeja, Lagos") |
| Add | `avatar_url` string nullable | Profile photo |
| Add | `rating` decimal(2,1) nullable | Seller rating (no reviews feature yet; can stay null) |
| Add | `sales_count` unsigned int, default 0 | Incremented on every completed sale |
| Add | `bank_name` string nullable | Shown as "GTBank •••• 4821" |
| Add | `paystack_recipient_code` string nullable | Needed to send payouts with Paystack Transfers |
| Add | `notification_prefs` json nullable | Email notification switches |
| Keep, but **mask on output** | `bank_account_number` | Never return the full number; return `******1234` |
| Keep | `address` | Still returned. ReDevice also needs several saved addresses, so there's a new `user_addresses` table below. |

The frontend uses `username` as the public display name ("Display name" on the sign-up form) and shows `business_name` instead when it's set.

```php
Schema::table('users', function (Blueprint $t) {
    $t->string('location')->nullable();
    $t->string('avatar_url')->nullable();
    $t->decimal('rating', 2, 1)->nullable();
    $t->unsignedInteger('sales_count')->default(0);
    $t->string('bank_name')->nullable();
    $t->string('paystack_recipient_code')->nullable();
    $t->json('notification_prefs')->nullable();
});
```

### `listings`

| Change | Column | Why |
| --- | --- | --- |
| Change enum | `condition_tier` → `A`, `B`, `C`, `D`, `PARTS` | ReDevice's grades (see the decisions table) |
| Change enum | `status` → add `draft`, `ended` | Saving drafts; auctions that finished |
| Add | `colour` string | Shown everywhere and in the title |
| Add | `network_lock` enum(`unlocked`,`carrier`,`locked`) nullable | Null for laptops |
| Add | `imei` string(15) nullable, **private** | Full IMEI, for blacklist checks and duplicate detection. Never returned. |
| Add | `imei_masked` string nullable | `35•••••••••4821`, safe to return |
| Add | `imei_status` enum(`clean`,`blacklisted`,`pending`,`not_applicable`) | IMEI check result |
| Add | `imei_checked_at` timestamp nullable | |
| Add | `listing_type` enum(`buy_now`,`auction`) default `buy_now` | Auctions |
| Add | `auction_start_price` decimal(12,2) nullable | |
| Add | `auction_current_bid` decimal(12,2) default 0 | |
| Add | `auction_bid_count` unsigned int default 0 | |
| Add | `auction_ends_at` timestamp nullable | |
| Add | `auction_high_bidder_id` foreignId nullable → users | |
| Add | `views` unsigned int default 0 | |
| Add | `saves_count` unsigned int default 0 | |
| Keep | `flaws_json` | Store a JSON **array of fault names**, e.g. `["Cracked screen", "Water damage"]`. The full list is in `src/config/catalog.js`. |

```php
Schema::table('listings', function (Blueprint $t) {
    $t->string('colour')->nullable();
    $t->enum('network_lock', ['unlocked', 'carrier', 'locked'])->nullable();
    $t->string('imei', 15)->nullable()->index();
    $t->string('imei_masked')->nullable();
    $t->enum('imei_status', ['clean', 'blacklisted', 'pending', 'not_applicable'])->default('pending');
    $t->timestamp('imei_checked_at')->nullable();
    $t->enum('listing_type', ['buy_now', 'auction'])->default('buy_now');
    $t->decimal('auction_start_price', 12, 2)->nullable();
    $t->decimal('auction_current_bid', 12, 2)->default(0);
    $t->unsignedInteger('auction_bid_count')->default(0);
    $t->timestamp('auction_ends_at')->nullable();
    $t->foreignId('auction_high_bidder_id')->nullable()->constrained('users');
    $t->unsignedInteger('views')->default(0);
    $t->unsignedInteger('saves_count')->default(0);
    $t->index(['status', 'device_type', 'brand', 'condition_tier', 'price']);
});
// Update the enums (MySQL needs a raw statement or doctrine/dbal to change enums):
// condition_tier: 'A','B','C','D','PARTS'
// status: 'draft','active','inactive','reserved','sold','ended'
```

**Validation by device type** (also in the contract):

| | IMEI | `network_lock` | `ram` | Battery health |
| --- | --- | --- | --- | --- |
| Phone | Required | Required | – | Required |
| Tablet | Optional | Required | Required | Required |
| Laptop | None | null | Required | Optional |

### `listing_images`

No change. The frontend sends `image_urls` (the first is primary) when creating or updating a listing. On update, replace the set.

### `orders`

| Change | Column | Why |
| --- | --- | --- |
| Change enum | `status` → add `accepted`, `cancelled` | Buyer acceptance step; cancelling an unpaid order |
| Add | `seller_id` foreignId → users | Faster seller queries (could also come through the listing) |
| Add | `item_amount` decimal(12,2) | The device price at purchase |
| Add | `buyer_fee` decimal(12,2) | Buyer protection fee (placeholder: 1.5% + ₦100, max ₦2,500) |
| Add | `seller_fee` decimal(12,2) | Platform commission, deducted on release (placeholder: 6%, min ₦500) |
| Change meaning | `total_amount` = item + buyer_fee + delivery_fee | |
| Add | `delivery_method` enum(`standard`,`express`,`pickup`) | Prices in `src/config/fees.js` |
| Add | `delivery_address` json | A **copy** at purchase: `{ full_name, phone_number, line1, line2, city, state }` |
| Add | `listing_snapshot` json | A **copy** of title, brand, model, storage, ram, colour, condition_tier and primary image at purchase |
| Add | `dispute_id` foreignId nullable | Quick link to the order's dispute |

```php
Schema::table('orders', function (Blueprint $t) {
    $t->foreignId('seller_id')->nullable()->constrained('users');
    $t->decimal('item_amount', 12, 2)->default(0);
    $t->decimal('buyer_fee', 12, 2)->default(0);
    $t->decimal('seller_fee', 12, 2)->default(0);
    $t->enum('delivery_method', ['standard', 'express', 'pickup'])->default('standard');
    $t->json('delivery_address')->nullable();
    $t->json('listing_snapshot')->nullable();
    $t->unsignedBigInteger('dispute_id')->nullable();
});
// status enum: 'pending','payment_secured','in_transit','delivered','accepted','completed','disputed','cancelled','refunded'
```

### `transactions`

| Change | Column | Why |
| --- | --- | --- |
| Add | `user_id` foreignId → users | **Required.** The Transactions page shows each user their own money history. |
| Add | `direction` enum(`in`,`out`) | Show + or − |
| Add | `description` string | e.g. "Sale · iPhone 14 Pro 256GB" |
| Change | `order_id` nullable | Payouts don't belong to an order |
| Change enum | `type` → add `escrow_release` | The sale credited to the seller's balance when the buyer accepts |

```php
Schema::table('transactions', function (Blueprint $t) {
    $t->foreignId('user_id')->constrained('users');
    $t->enum('direction', ['in', 'out']);
    $t->string('description')->default('');
    $t->unsignedBigInteger('order_id')->nullable()->change();
    $t->index(['user_id', 'created_at']);
});
// type enum: 'escrow_deposit','escrow_release','platform_commission','seller_payout','refund'
```

Which rows to write, and when:

| When | Rows |
| --- | --- |
| Buyer pays | buyer: `escrow_deposit` · out · success |
| Buyer accepts (or auto-accept after 24h) | seller: `escrow_release` · in · success, and seller: `platform_commission` · out · success |
| Payout requested | seller: `seller_payout` · out · pending, then success or failed from Paystack |
| Refund | buyer: `refund` · in · success |

### `disputes`

| Change | Column | Why |
| --- | --- | --- |
| Change enum | `status` → add `under_review`, `resolved_partial`, `closed` | |
| Add | `reason_code` enum(`not_as_described`,`not_received`,`damaged_in_transit`,`wrong_item`,`other`) | The reason picked in the form. (`reason` stays as the buyer's description.) |
| Add | `desired_outcome` enum(`refund`,`return`,`partial_refund`) | |
| Add | `evidence_urls` json | Several photos (keep `evidence_url` as the first) |
| Add | `refund_amount` decimal(12,2) nullable | Set when resolved |
| Add | `resolved_at` timestamp nullable | |

```php
Schema::table('disputes', function (Blueprint $t) {
    $t->enum('reason_code', ['not_as_described', 'not_received', 'damaged_in_transit', 'wrong_item', 'other']);
    $t->enum('desired_outcome', ['refund', 'return', 'partial_refund']);
    $t->json('evidence_urls')->nullable();
    $t->decimal('refund_amount', 12, 2)->nullable();
    $t->timestamp('resolved_at')->nullable();
});
// status enum: 'open','under_review','resolved_refund','resolved_payout','resolved_partial','closed'
```

---

## 2. New tables

```php
// Status history for orders (drives the escrow progress bar) and disputes.
Schema::create('order_events', function (Blueprint $t) {
    $t->id();
    $t->foreignId('order_id')->constrained()->cascadeOnDelete();
    $t->string('status');
    $t->string('note')->nullable();
    $t->timestamps();
});

Schema::create('dispute_messages', function (Blueprint $t) {
    $t->id();
    $t->foreignId('dispute_id')->constrained()->cascadeOnDelete();
    $t->foreignId('author_id')->nullable()->constrained('users'); // null = ReDevice staff
    $t->enum('role', ['buyer', 'seller', 'admin']);
    $t->string('author_name');
    $t->text('body')->nullable();
    $t->json('attachments')->nullable();
    $t->timestamps();
});

Schema::create('user_addresses', function (Blueprint $t) {
    $t->id();
    $t->foreignId('user_id')->constrained()->cascadeOnDelete();
    $t->string('label')->default('Address');
    $t->string('full_name');
    $t->string('phone_number');
    $t->string('line1');
    $t->string('line2')->nullable();
    $t->string('city');
    $t->string('state');
    $t->timestamps();
});

Schema::create('bids', function (Blueprint $t) {              // every bid, not just the highest
    $t->id();
    $t->foreignId('listing_id')->constrained();
    $t->foreignId('bidder_id')->constrained('users');
    $t->decimal('amount', 12, 2);
    $t->timestamps();
});

Schema::create('saved_listings', function (Blueprint $t) {
    $t->foreignId('user_id')->constrained()->cascadeOnDelete();
    $t->foreignId('listing_id')->constrained()->cascadeOnDelete();
    $t->timestamps();
    $t->primary(['user_id', 'listing_id']);
});

Schema::create('payments', function (Blueprint $t) {          // Paystack attempts, for reconciliation
    $t->string('reference')->primary();
    $t->foreignId('order_id')->constrained();
    $t->unsignedBigInteger('amount_kobo');
    $t->string('status');                                     // success | failed | abandoned | refunded
    $t->json('raw')->nullable();                              // Paystack verify/webhook payload
    $t->timestamps();
});

// Buyer ↔ seller messages
Schema::create('conversations', function (Blueprint $t) {
    $t->id();
    $t->foreignId('listing_id')->constrained();
    $t->foreignId('buyer_id')->constrained('users');
    $t->foreignId('seller_id')->constrained('users');
    $t->foreignId('order_id')->nullable()->constrained();     // set when the buyer pays
    $t->timestamp('buyer_last_read_at')->nullable();
    $t->timestamp('seller_last_read_at')->nullable();
    $t->boolean('blocked_by_buyer')->default(false);
    $t->boolean('blocked_by_seller')->default(false);
    $t->timestamps();                                          // updated_at = last activity
    $t->unique(['listing_id', 'buyer_id']);
});

Schema::create('conversation_messages', function (Blueprint $t) {
    $t->id();
    $t->foreignId('conversation_id')->constrained()->cascadeOnDelete();
    $t->foreignId('sender_id')->nullable()->constrained('users');   // null = system message
    $t->enum('role', ['buyer', 'seller', 'system']);
    $t->text('body')->nullable();                                    // stored already masked
    $t->json('attachments')->nullable();
    $t->boolean('masked')->default(false);
    $t->timestamps();
    $t->index(['conversation_id', 'created_at']);
});

Schema::create('conversation_reports', function (Blueprint $t) {
    $t->id();
    $t->foreignId('conversation_id')->constrained()->cascadeOnDelete();
    $t->foreignId('reported_by')->constrained('users');
    $t->enum('reason', ['scam', 'off_platform', 'abusive', 'spam', 'other']);
    $t->text('details')->nullable();
    $t->string('status')->default('open');
    $t->timestamps();
});

Schema::create('support_tickets', function (Blueprint $t) {
    $t->id();
    $t->string('ticket_number')->unique();                    // e.g. SUP-4K9QX2
    $t->foreignId('user_id')->nullable()->constrained();
    $t->string('name');
    $t->string('email');
    $t->string('topic');
    $t->unsignedBigInteger('order_id')->nullable();
    $t->text('message');
    $t->string('attachment_url')->nullable();
    $t->timestamps();
});
```

Laravel's own tables also cover sign-in: `personal_access_tokens` (Sanctum) and `password_reset_tokens`.

---

## 3. Endpoints to create

The backend document defines three endpoints. Here's what each needs:

| Endpoint | Status |
| --- | --- |
| GET `/api/listings/get.php` | ✅ Works as defined. Please also support the extra filters, pagination `meta` and fields in the contract. |
| POST `/api/users/update-bank.php` | ✅ `action: "verify"` works exactly as in the document. Please define `action: "save"`. |
| POST `/api/transactions/initialize.php` | ⚠️ Please also accept `delivery_method`, `delivery_address` and `save_address`, and return `access_code`, `order_id` and `email`. |

**Everything else is new.** The full list with requests and responses is in [api-contract.md](api-contract.md) §4. In build order:

1. **Auth:** register, login, logout, me, verify-email, resend-verification, forgot-password, validate-reset-token, reset-password
2. **Listings:** show, similar, create, update, delete, mine, saved, save/unsave, check-imei, suggestions, price-estimate, bid
3. **Uploads:** `uploads/create.php` (photos for listings, disputes, messages and avatars)
4. **Orders:** get, show, ship, confirm-delivery, accept, cancel; plus `transactions/verify.php` and the Paystack webhook
5. **Money:** transactions get, summary, payout; `banks/get.php`
6. **Users:** update-profile, update-email, change-password, update-notifications, addresses (get/add/delete), delete-account, dashboard
7. **Disputes:** get, show, create, reply (and resolution in the admin tool)
8. **Messages:** conversations, unread-count, start, show, send, read, report, block, unblock
9. **Support:** create-ticket

---

## 4. Scheduled jobs (Laravel scheduler)

| Job | Frequency | What it does |
| --- | --- | --- |
| Close auctions | every minute | `auction_ends_at` passed → listing `ended`. *(The winner's checkout still needs to be designed; see section 6.)* |
| Auto-accept | every 5 minutes | Orders `delivered` with `inspection_expires_at` in the past → `accepted` → `completed`, and release escrow (write the transactions, increment `sales_count`). |
| Payout status | webhook | Paystack `transfer.success` / `transfer.failed` → update the `seller_payout` row |
| Emails | queued | Verification, password reset, order updates, payouts, new messages (at most one email per conversation every 15 minutes). Respect `notification_prefs`. |

---

## 5. Security checklist

- Identify the user from the **token**, not from `user_id` or `buyer_id` in the body.
- Never return passwords, full bank account numbers or full IMEIs.
- Recalculate every price, fee and total on the server.
- Check ownership on every order, dispute, listing and conversation endpoint (`403`).
- Enforce the order state machine (`409 invalid_status` for the wrong step).
- Mask contact details in messages until the order is paid, **when saving the message** (not when displaying it).
- Rate-limit login, register, forgot-password and resend-verification (`429`).
- Verify Paystack webhook signatures.
- Allow the frontend's origin in `config/cors.php`, and allow the `Authorization` header.

---

## 6. Open questions

| Question | Notes |
| --- | --- |
| Paying for a won auction | Not built on either side. When an auction ends with bids, how does the winner pay? (For example: create a `pending` order and email them a checkout link.) |
| Admin tool | Staff need to resolve disputes, review reports and handle refunds. Filament or Nova would be quick in Laravel. |
| IMEI provider | Which service checks blacklists? The frontend handles `pending` if the result is slow. |
| Final fee numbers | Placeholders in `src/config/fees.js`. The server's numbers must match. |
| Email verification | The backend document's `is_verified` is used as "email verified". If it means something else (like seller KYC), add `email_verified_at` and tell us. |
