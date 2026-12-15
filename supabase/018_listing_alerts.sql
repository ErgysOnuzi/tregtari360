BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS listing_alerts(user_id BIGINT NOT NULL REFERENCES users(id),listing BIGINT NOT NULL REFERENCES listings(id),kind TEXT NOT NULL CHECK(kind IN ('price','stock')),target_price BIGINT NOT NULL DEFAULT 0 CHECK(target_price>=0),state TEXT NOT NULL CHECK(state IN ('armed','triggered')),created BIGINT NOT NULL,triggered BIGINT,PRIMARY KEY(user_id,listing,kind));
CREATE INDEX IF NOT EXISTS listing_alerts_ready ON listing_alerts(listing,state,kind);
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
