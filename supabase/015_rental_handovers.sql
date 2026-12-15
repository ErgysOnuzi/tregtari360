BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS rental_handovers(order_id BIGINT PRIMARY KEY REFERENCES orders(id),state TEXT NOT NULL CHECK(state IN ('prepared','received','return_reported','returned')),pickup_note TEXT NOT NULL DEFAULT '',receipt_note TEXT NOT NULL DEFAULT '',return_note TEXT NOT NULL DEFAULT '',inspection_note TEXT NOT NULL DEFAULT '',prepared_at BIGINT NOT NULL,received_at BIGINT,return_reported_at BIGINT,returned_at BIGINT,updated BIGINT NOT NULL);
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
