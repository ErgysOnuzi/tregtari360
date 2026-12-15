BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS order_fulfillment(
 order_id BIGINT PRIMARY KEY REFERENCES orders(id),
 method TEXT NOT NULL CHECK(method IN ('pickup','shipping')),
 destination TEXT NOT NULL DEFAULT '',
 buyer_note TEXT NOT NULL DEFAULT '',
 seller_note TEXT NOT NULL DEFAULT '',
 carrier TEXT NOT NULL DEFAULT '',
 tracking TEXT NOT NULL DEFAULT '',
 state TEXT NOT NULL CHECK(state IN ('requested','ready','dispatched','received')),
 updated BIGINT NOT NULL
);
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
