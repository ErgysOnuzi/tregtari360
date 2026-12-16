# Tregtari360 — marketplace

Albanian responsive marketplace: Shitje (retail), Stok (wholesale inventory), Me qira (daily rentals), Ankand (auctions). Node 22.13+, SQLite for local development and PostgreSQL (including self-hosted Supabase) for production deployment. Run npm ci before starting.

## Run
```sh
npm run check
npm test
npm start
```
Open http://localhost:3000. Create two accounts to test seller/buyer workflows. There are no fake live listings; publish your own.

- Accounts use salted scrypt passwords and hashed, expiring HttpOnly sessions.
- Sellers publish listings with photos, category, location, price, quantity/minimum or auction end. Seller dashboard can pause eligible listings and update order status.
- Purchases decrement inventory in a transaction. Wholesale minimums are enforced, with a final remainder exception to prevent stranded stock. Rental dates use exclusive end dates and reject overlaps. Auctions validate increments and server time, settle on requests or every 15 seconds, and create winner orders.
- Orders and bids persist in the selected SQLite or PostgreSQL backend; participants can view their own order contact emails. Favorites are account-based.
- Orders represent agreed offline transactions, not collected payments. Automated carrier integration, payment processing, identity verification and approved legal terms are not implemented. Manual delivery and pickup coordination is supported. Private listing conversations, seller profiles, completed-order reviews, reporting, moderation and audit logs are implemented. Email verification and password reset require a working self-hosted SMTP service.

## Verification
The integration suite uses a temporary database and independent accounts. It checks stock races, permissions, rentals, minimum bids and idempotent settlement. GitHub Actions runs it on pushes.

## Hosting
Run one Node instance with persistent writable DATA_DIR (default ./data). Production uses PostgreSQL; set PORT, HOST, DATABASE_BACKEND=postgres and COOKIE_SECURE=1 behind HTTPS. Do not expose the data directory or database directly to the internet. This app is not a static GitHub Pages/Vercel frontend; it needs a persistent Node process and database. Run load tests before considering multiple replicas. Before public launch configure verified email, HTTPS, backup/restore, privacy/legal flows, payment arrangements and test load and security.

## Email and administrator
Set PUBLIC_URL to the HTTPS public origin and EMAIL_FROM to the sender served by your self-hosted mail system. Tregtari360 supports self-hosted SMTP only; no external email SaaS transport is included. Configure SMTP submission (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`). STARTTLS is required by default; set `SMTP_IGNORE_TLS=1` only for an explicitly trusted private network. Set REQUIRE_VERIFIED_EMAIL=1 to block unverified trading. Never commit secrets. Register and verify the intended administrator account, then run `docker compose exec marketplace node server.js --grant-admin you@example.com` on the host. The grant is local-only and requires a verified email. No default admin credentials exist. See [self-hosted mail readiness](deploy/MAIL.md) for DNS, sender-domain and rollout requirements.

## Seller edits and backups
Sellers can edit descriptions, prices and replenish quantities; auctions cannot be changed after a bid. The checkout rejects a changed quoted price. For SQLite development instances, run `docker compose exec marketplace node server.js --backup` to create and integrity-check a timestamped backup under `/app/data/backups`. PostgreSQL deployments use `pg_dump --format=custom` and the protected backup scripts described in the release runbook. Copy backups to restricted off-host storage and test restores.

## PostgreSQL / Supabase
See [deployment guide](deploy/SUPABASE.md). Use a dedicated PostgreSQL database and private schema in a dedicated Supabase project or self-hosted Supabase instance; the application handles authentication. CI verifies both database modes.

## Release operations
See [release runbook](deploy/RELEASE.md). Catalog supports up to three photos, category/subcategory filters, price/city filtering, pagination, in-app notifications (polling), manually featured listings, business verification, suspension and disputes. Admin 2FA is available via local enrollment and encrypted TOTP secrets; set REQUIRE_ADMIN_2FA=1 for public deployment. Offline settlement only; no payment integration.

## Catalog productivity
Saved searches are private to each account (up to 20). Storefront links filter active listings by seller. Compare up to four same-kind listings. The CSV importer accepts up to 50 sales/wholesale rows, validates every row, previews before confirmation, and inserts the entire batch atomically. Export Excel to the supplied CSV format; direct XLSX files are not supported. Apply all numbered SQL migrations before deployment.

## Public links and mobile installation
Active, non-moderated listings have public /listing/:id URLs, server-rendered listing summaries and social metadata. Set PUBLIC_URL to the HTTPS site for canonical URLs and sitemap. Public images and sitemap exclude hidden/suspended listings. A web app manifest and service worker provide basic install/offline fallback on compatible browsers; transactions always require a network connection. Capacitor Android/iOS projects are included under `apps/mobile`; signing keys, store accounts and published binaries remain external. See [native applications](apps/README.md) for build and store requirements.

## Browser release gate
GitHub Actions builds the production Dockerfile, launches an isolated disposable container and runs a Chromium browser smoke test (desktop and mobile). It covers registration, stock publication, buyer purchase, public deep links, mobile layout and saved searches. This does not replace full browser/device coverage, performance or live deployment acceptance testing.

## Advanced trading
Rentals support daily rates plus optional seven-day and 30-day packages; the server quotes the cheapest valid combination and prevents overlapping reservations. Auctions support a private reserve and a configurable minimum increment. Below-reserve auctions end without a sale. Existing listings retain their original daily pricing and €1 increment. Hourly bookings use a separate fixed listing unit, UTC timestamps and whole-hour durations (1–168 hours). Hourly listings cannot mix day-based packages; existing day listings retain their original unit.

## Manual billing and analytics
Administrators configure promotion/subscription products, pricing and duration. Users request them at a confirmed quoted price, and administrators manually approve or reject with an audit note and confirmation of offline payment when applicable. Promotions extend listing visibility; plan approval records duration and configured listing/import entitlements. Commission reporting is an estimate only, not a charge or payable ledger. No automatic payments, withdrawals, real invoices or provider refunds are implemented.

## Language selection
The public navigation, key catalog labels, category labels, login and selected account actions support Albanian, English and German, with the selection saved on the device. Untranslated workflows, messages and user-generated content retain Albanian/original text. Full translations and localization QA remain necessary.

## Sales reporting
Seller and administrator reports aggregate orders by creation date, type and current status. A date range is limited to 366 days, with completed-order volume and daily bars. CSV exports contain aggregates, not customer data. Reports show order values rather than collected funds. Browser CI checks English and German selection and persistence.

## Launch hardening
Optional transaction request keys prevent duplicate purchases, rentals and bids on retries; the browser reuses its key for an uncertain request on the same form. PRODUCTION_LOCKDOWN checks essential configuration. HTTPS health checks and systemd backup/monitoring templates are included but not installed. Legal policy drafting checklist requires operator-specific review and publication before launch.

## Subscription entitlements
Administrators configure the free tier and paid plan limits for active listings and CSV rows per import. Defaults preserve existing unlimited practical access (1,000,000 active listings, 50 rows). Purchase requests snapshot the configured limits; approval after offline settlement enables those limits until expiry. The highest current limit applies, and existing active listings are not automatically removed after expiry. New publications, reactivation and import are checked server-side. No automatic payment or subscription renewal.

## Account security and personal data
The account dashboard includes password rotation and revocation of every session, including administrator step-up sessions. Both actions require the current password. The password-change route invalidates outstanding password-reset tokens. Account exports require the current password and offer paginated JSON downloads for profile, own listing metadata, participant orders, own bids, authored messages/reviews/reports, opened disputes, favorites, saved searches and billing requests. Images, credentials, tokens, other participants' contact details and private message bodies authored by others are excluded. This is a scoped self-service export, not a complete legal data-access or deletion process; the operator must handle remaining verified privacy requests and retention obligations.

## Order fulfillment
Buyers can request pickup or shipping on sales, wholesale and won-auction orders. Only the buyer and seller can access that order's fulfillment information. The seller marks pickup ready or a shipment dispatched, optionally entering carrier and tracking information. The buyer confirms receipt. If a fulfillment record exists, completion requires buyer receipt; cancellation after preparation or dispatch must be handled through a dispute. Orders without a fulfillment record retain the previous offline completion behavior. Delivery charges, carrier verification, label purchase, payment and refunds remain external. Apply the new numbered PostgreSQL migration and refresh runtime grants before deploying. Docker browser CI now exercises the two-account shipping lifecycle from buyer request through seller dispatch, tracking, buyer receipt and seller completion. Pickup-specific and live carrier behavior still require explicit acceptance testing.

## Catalog performance and release checks
Catalog, favorites and seller dashboard collection responses omit embedded image data and full descriptions; catalog cards lazily request same-origin public image endpoints. The detail endpoint still returns full descriptions and gallery data. Both database integration suites check the collection/detail distinction. A bounded loopback-only Docker CI smoke benchmark checks 48 requests with four concurrent workers, a 256 KiB catalog response budget and a 3-second p95 latency budget. These are regression checks with disposable test data, not production capacity estimates. The extended browser suite verifies localized account controls and the shipping lifecycle. The operator still needs to test real data volume, peak traffic, pickup, email delivery and the configured PostgreSQL deployment.

## Negotiation center
Sale and wholesale sellers can enable negotiation per listing (off by default). A buyer submits a quantity, unit price in euro cents and an optional note. One active proposal per buyer/listing, 48-hour reply windows and a seven-day maximum negotiation period, with at most 18 counteroffers. Only the counterparty may accept/reject/counter, and the current proposer may withdraw. Version checks reject stale replies; a repeated acceptance returns the same order. Negotiation does not reserve inventory. Acceptance rechecks visibility, account restrictions, stock, minimum quantity and seller opt-in, creates an offline-settlement order at the agreed price and decrements stock in one transaction. The proposal history is private to participants. The paginated negotiation inbox and exports include the new records. No online payment or escrow is implied.

## Order timeline
New orders append transactional milestones with sequential identifiers, role and server timestamp. Negotiated-price acceptance, delivery/pickup requests, preparation/dispatch, receipt, completion/cancellation and dispute opening/resolution are recorded. Only participants can read the timeline. Existing orders without a recorded creation event are marked as incomplete history instead of fabricating past events. The privacy center can export participant order timelines and the user's own negotiation event notes. Apply all numbered PostgreSQL migrations including 011 and 012, refresh restricted runtime grants and rerun preflight before starting the release.

## Order documents and inventory history
New orders preserve the listing title and buyer/seller display and business names at creation. Participants can open a printable order summary containing the agreed total, quantity, rental dates, current order/payment status and snapshotted transfer instructions if available. The browser print dialog can save a PDF without paid document services. This is an order summary, not a tax invoice, VAT document, bank receipt or evidence of money movement. Older orders explicitly identify profile information as current rather than historical. The seller's private stock ledger records opening quantities, CSV imports, restocks, direct and negotiated sales, auction sales and stock returned after order cancellation. Each event is stored in the inventory transaction with signed quantity and resulting balance; existing listings without opening history are marked incomplete. No historical movement is invented. Apply migration 014 and refresh restricted runtime grants before deploying. Verify the print layout, participant permissions and ledger reconciliation in acceptance testing.

## Bank reconciliation
Seller and platform administrator dashboards show manually recorded transfer amounts grouped by transfer and order state. The date filter uses order/request creation dates (UTC, end exclusive), with a maximum 366-day interval. Search by title, customer name or payment reference, filter transfer state, and export the current 50-row page to CSV. Reported transfers appear first. Cancelled orders and rejected billing requests remain visible for review but are excluded from the active summary cards. No live bank feed or automatic debit exists; seller and platform administrator confirmations remain manual and require independent bank verification. No additional paid service is required.

## Rental handover and return
The seller prepares a confirmed rental, the renter confirms receipt no earlier than the booked start, the renter reports return, and the seller records inspection and confirms physical receipt. Each transition records timestamp, actor role and optional notes. Once the workflow begins, completion requires confirmed return and the rental end date to have passed. Cancellation after receipt uses the dispute process. Older orders without a handover record retain the existing completion behavior. Early return does not release booked dates or automatically refund anything. The two parties can access their rental history; own notes are included in the account export. Apply migration 015 before startup.

## Bulk listing management
Select up to 50 owned active/paused listings and preview activation, pausing or a price change between -90% and +100%. The server checks plan capacity, available quantity, auction restrictions, ownership and price boundaries; confirmation includes expected old/new values and rejects stale previews. The full batch commits atomically. Listings are not deleted by bulk actions.

## Auction extensions and reserve notifications
Sellers may opt into anti-sniping before the first bid on an active auction. Accepted bids in the final 120 seconds can extend the deadline to 120 seconds after the bid, at most ten extensions and no more than 20 minutes beyond the original deadline. The setting cannot be changed after bidding starts; ordinary auctions keep their existing fixed deadlines. The public listing shows the rule and extension count. When a bid first meets the private reserve, the seller and bidder receive a notification without revealing the reserve amount. Apply migration 016 before startup. New module-specific scenarios require dedicated verification beyond the existing CI suite.
