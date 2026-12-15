BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS auction_extensions(listing BIGINT PRIMARY KEY REFERENCES listings(id),enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),original_end BIGINT NOT NULL,extension_count INTEGER NOT NULL DEFAULT 0 CHECK(extension_count BETWEEN 0 AND 10));
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
