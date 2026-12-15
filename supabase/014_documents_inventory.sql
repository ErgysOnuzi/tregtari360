BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS order_document_snapshots(order_id BIGINT PRIMARY KEY REFERENCES orders(id),title TEXT NOT NULL,buyer_name TEXT NOT NULL,seller_name TEXT NOT NULL,buyer_business TEXT NOT NULL DEFAULT '',seller_business TEXT NOT NULL DEFAULT '',created BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS inventory_events(listing BIGINT NOT NULL REFERENCES listings(id),seq BIGINT NOT NULL,action TEXT NOT NULL CHECK(action IN ('opening','import','restock','sale','negotiated_sale','return','auction_sale','adjustment')),delta BIGINT NOT NULL,balance BIGINT NOT NULL CHECK(balance>=0),order_id BIGINT REFERENCES orders(id),created BIGINT NOT NULL,PRIMARY KEY(listing,seq));
CREATE INDEX IF NOT EXISTS inventory_events_recent ON inventory_events(listing,created DESC);
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
