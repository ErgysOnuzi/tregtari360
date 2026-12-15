BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS order_events(order_id BIGINT NOT NULL REFERENCES orders(id),seq BIGINT NOT NULL,actor_role TEXT NOT NULL CHECK(actor_role IN ('buyer','seller','system','admin')),action TEXT NOT NULL,created BIGINT NOT NULL,PRIMARY KEY(order_id,seq));
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
