# ReDevice — frontend

Vue 3 frontend for **ReDevice**, a marketplace for used, damaged and for-parts phones, tablets and laptops. Every IMEI is checked, devices are honestly graded, and payments are held in escrow (via Paystack) until the buyer accepts the device.

There is no backend yet. The app runs fully on an **in-browser mock API**. It is built so the real API can replace the mocks without touching any component, page or store.

---

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env      # mocks are on by default
npm run dev               # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |

### Demo accounts (mock mode)

| Role | Email | Password |
| --- | --- | --- |
| Buyer | `buyer@demo.com` | `demo1234` |
| Seller | `seller@demo.com` | `demo1234` |

The two accounts have five orders between them:
- one completed
- one shipped
- one paid and waiting to ship
- one delivered and waiting for the buyer to accept
- one with an open dispute (`DSP-0001`)

Both accounts have matching transaction history, and three message threads: a question about a listing (with a hidden phone number), a paid order's chat and a shipped order's chat. The login page has one-click buttons for both.

Everything you create (accounts, listings, orders, bids, disputes) is saved in your browser's localStorage, so it survives a refresh. To restore the seed data, use **Reset demo data** in the footer. It's only shown in development.

### Demo triggers

| Do this | To see |
| --- | --- |
| Sign in as `fail@test.com` | "Invalid credentials" error |
| Search for `error` | Search error state with retry |
| Enter an IMEI ending in `0000` | Blacklisted IMEI |
| Open `/verify-email?token=expired` | Expired verification link |
| Open `/reset-password?token=demo` | A valid reset link (any other token is invalid; `expired` is expired) |
| Click **Dev · Simulate clicking the email link** on Verify email | Email verified |
| Click **Fail payment** in the Paystack test popup | Payment failed, with retry |
| Click **Dev · Simulate admin resolution** on a dispute | Dispute resolved and refund issued |
| Send a phone number, email or link in Messages before the order is paid | `[contact hidden]` and a notice |
| Open `/dev/components` | Gallery of every UI component (development only) |

---

## Environment variables

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_USE_MOCKS` | `true` | `true` answers every API call from `src/mocks/`. Set it to `false` to use the network. |
| `VITE_API_URL` | `http://localhost:8000` | Base URL of the Laravel backend. The frontend appends paths like `/api/listings/get.php`. |

Vite builds these into the bundle at build time, so never put secrets in them.

---

## Switching from mocks to the real API

The backend is **Laravel + MySQL**. The frontend speaks the format from the backend's own data model document: `/api/<resource>/<action>.php` URLs, the `{ status, message, data }` envelope, snake_case fields, integer ids and its status names.

1. Read **[docs/backend-changes-needed.md](docs/backend-changes-needed.md)** (what to add to the backend's data model, with Laravel migrations), **[docs/api-contract.md](docs/api-contract.md)** (every endpoint) and **[docs/backend-integration-guide.md](docs/backend-integration-guide.md)** (how it fits together).
2. Set `VITE_USE_MOCKS=false` and `VITE_API_URL=https://api.your-domain`, then rebuild.
3. Replace the simulated Paystack popup with Paystack Inline JS. The places to change are marked `TODO(paystack)`:
   - `src/services/paymentService.js` explains the call to make.
   - `src/pages/checkout/CheckoutPage.vue` is where the popup opens; call `onPaymentResult()` from Paystack's callbacks.
   - `src/components/checkout/MockPaystackModal.vue` can then be deleted.

Nothing else changes:
- **URLs:** every one is in `src/services/endpoints.js`. If the Laravel routes differ, change that file only.
- **Field names:** the translation between the API's snake_case fields and the screens lives in `src/services/wire/*.js`, one file per entity.
- **Requests and errors:** `src/services/http.js` sends requests, unwraps the envelope, and turns errors (including Laravel's `errors: { field: [...] }`) into inline form messages.
- **The fake API** (`src/mocks/gateway.js` + `handlers/`) answers in exactly the backend format, so it doubles as a reference implementation.

---

## Folder structure

```
src/
  assets/main.css        Design tokens (CSS variables, light + dark), Tailwind setup, utilities
  config/                Single sources of truth: currency, fees (placeholder numbers), grades,
                         catalogue (brands/models), statuses, navigation, auctions, disputes
  services/              API layer: http.js, endpoints.js (every URL), wire/ (API ↔ app field mapping),
                         and one service per area (authService, listingService, …)
  mocks/                 Mock API: server.js (router + latency), db.js (localStorage), seed.js,
                         handlers/* (one per area), models.js (JSDoc typedefs)
  stores/                Pinia: auth, ui (toasts, theme, confirm), listings (saved), checkout,
                         orders, transactions, disputes
  composables/           useTheme, useToast, useConfirm, useCountdown, usePagination,
                         useQueryFilters (filters ↔ URL), useRequest, useForm, useFocusTrap, …
  components/
    ui/                  Base components: buttons, fields, modal, toast, table, stepper, uploader, …
    layout/              Header, category bar, mobile drawer, footer, dashboard sidebar
    listing/             Listing card, gallery, spec table, countdown, trust strip, escrow timeline
    listing-form/        Create/edit listing sections and form model
    home/ search/ checkout/ dashboard/ legal/ auth/
  layouts/               Default, Auth, Dashboard, Legal (chosen by route meta.layout)
  pages/                 public/ auth/ checkout/ dashboard/ legal/ (+ dev/ gallery)
  content/faq.js         Draft FAQ copy
  router/index.js        Routes, auth guards, titles and meta descriptions, scroll behaviour
docs/                    backend-changes-needed.md, api-contract.md, backend-integration-guide.md, data-map.md
```

**Conventions**
- Components and stores never import mock data. They call services.
- Money is whole Naira everywhere. Change the currency in `src/config/currency.js`.
- Every color comes from the tokens in `main.css`, which has a light and a dark set. Dark mode follows the system setting until the viewer picks one.
- Every data view has loading (skeleton), empty and error states.

---

## Placeholders to replace before launch

- **Legal text.** Terms, Privacy, Returns and Copyright have realistic headings, but every body reads `[PLACEHOLDER — legal team to supply]`.
- **Fees.** Every value in `src/config/fees.js`: selling fee, buyer protection, delivery prices, payout minimum and inspection window.
- **FAQ copy.** `src/content/faq.js` is draft copy.
- **Social links and contact addresses.** In `src/config/navigation.js`, `src/config/support.js` and the Copyright page.
- **Device photos.** They're generated grey silhouettes (`src/utils/deviceArt.js`), used for the seed data and as a fallback when a listing has none.

## Known limitations of mock mode

- Uploaded photos are shrunk to about 900px and stored as data URLs in localStorage. Browsers allow roughly 5MB per site, so after a few dozen uploads saving to localStorage stops. The app keeps working, but new data won't survive a refresh. Reset demo data clears it.
- Auctions close when their timer ends, but **paying for a won auction isn't built yet**. The contract doesn't cover it either. It needs an "auction won → checkout" flow on both sides.
- The backend must run the 24-hour inspection auto-accept as a scheduled job. The mock does it whenever a request is made.

---

## Accessibility & QA

- Contrast meets WCAG AA. There are visible focus rings, every input has a label, and errors and toasts are announced with `aria-live`.
- Modals and the drawer trap focus, close on Escape, and return focus when they close. Menus, tabs, the gallery and filters work from the keyboard.
- `prefers-reduced-motion` is respected.
- Each route has its own `<title>` and meta description. Images are lazy-loaded with fixed sizes.

**What I tested** (headless Chrome, scripted):
- Every route at 375px and 1280px in light and dark mode, signed out, as the seller and as the buyer. There were no console warnings or errors and no horizontal overflow.
- The full buyer journey: browse, buy now, a failed then successful payment, order success, confirm delivery, accept, then a dispute with a reply and a resolution.
- The full seller journey: ship with tracking, create a listing from IMEI check to publish (with a photo upload), pause it, request a payout, and reply to the dispute.
- `npm run build` passes.

I didn't check 768px and 1440px separately; the layouts switch at the same breakpoints. I haven't tested on a real phone or with a screen reader.

---

## Deployment

The app is a static single-page app: build it once and serve `dist/` from any web server.

```bash
VITE_USE_MOCKS=false VITE_API_URL=https://api.redevice.ng npm run build
# upload dist/ to the server, e.g. /var/www/redevice
```

### Nginx (HTTPS + history-mode fallback)

```nginx
server {
  listen 80;
  server_name redevice.ng www.redevice.ng;
  return 301 https://redevice.ng$request_uri;
}

server {
  listen 443 ssl http2;
  server_name redevice.ng;

  ssl_certificate     /etc/letsencrypt/live/redevice.ng/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/redevice.ng/privkey.pem;

  root /var/www/redevice;
  index index.html;

  # Hashed build assets can be cached forever.
  location /assets/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    try_files $uri =404;
  }

  # Vue Router history mode: unknown paths serve index.html.
  location / {
    add_header Cache-Control "no-cache";
    try_files $uri /index.html;
  }

  add_header X-Content-Type-Options nosniff;
  add_header Referrer-Policy strict-origin-when-cross-origin;
  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml;
}
```

Get a free certificate with Certbot: `sudo certbot --nginx -d redevice.ng -d www.redevice.ng`.

Other things to set up:
- If the API runs on a different domain, allow the site's origin in the API's CORS settings.
- Add the Paystack domains to your Content-Security-Policy once you switch to Paystack Inline.
- Don't deploy with mocks on. `VITE_USE_MOCKS=true` turns on the demo data and the dev-only buttons.
