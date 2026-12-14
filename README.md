# Tregtari360 — marketplace

Albanian responsive marketplace: Shitje (retail), Stok (wholesale inventory), Me qira (daily rentals), Ankand (auctions). Node 22.13+ and built-in SQLite; no third-party dependencies.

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
- Orders and bids persist in SQLite; participants can view their own order contact emails. Favorites are account-based.
- Orders represent agreed offline transactions, not collected payments. Delivery, payment processing, identity verification, email verification/password reset, moderation/reporting, and legal terms are not implemented.

## Verification
The integration suite uses a temporary database and independent accounts. It checks stock races, permissions, rentals, minimum bids and idempotent settlement. GitHub Actions runs it on pushes.

## Hosting
Run one Node instance with persistent writable DATA_DIR (default ./data). Set PORT, HOST and COOKIE_SECURE=1 behind HTTPS. Back up SQLite using its online backup tooling, not a raw copy while WAL is active. Do not expose the data directory. This app is not a static GitHub Pages/Vercel frontend; it needs a persistent Node process and disk. For multiple instances, migrate to a shared transactional database. Before public launch add verification, abuse controls, moderation, audit and privacy/legal flows, and test load, recovery and security.
