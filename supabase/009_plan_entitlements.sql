BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS plan_features(product TEXT PRIMARY KEY REFERENCES billing_products(code),listing_limit BIGINT NOT NULL CHECK(listing_limit BETWEEN 0 AND 1000000),csv_limit BIGINT NOT NULL CHECK(csv_limit BETWEEN 0 AND 50));
CREATE TABLE IF NOT EXISTS purchased_features(request_id BIGINT PRIMARY KEY REFERENCES billing_requests(id),listing_limit BIGINT NOT NULL CHECK(listing_limit BETWEEN 0 AND 1000000),csv_limit BIGINT NOT NULL CHECK(csv_limit BETWEEN 0 AND 50));
CREATE TABLE IF NOT EXISTS free_plan(id BIGINT PRIMARY KEY CHECK(id=1),listing_limit BIGINT NOT NULL CHECK(listing_limit BETWEEN 0 AND 1000000),csv_limit BIGINT NOT NULL CHECK(csv_limit BETWEEN 0 AND 50));
CREATE INDEX IF NOT EXISTS entitlement_lookup ON billing_requests(user_id,kind,status,expires);

REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
