BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS transaction_keys(user_id BIGINT NOT NULL REFERENCES users(id),request_key TEXT NOT NULL,payload_hash TEXT NOT NULL,response TEXT NOT NULL,created BIGINT NOT NULL,PRIMARY KEY(user_id,request_key));
CREATE INDEX IF NOT EXISTS transaction_keys_created ON transaction_keys(created);
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
