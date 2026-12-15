BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS rental_units(listing BIGINT PRIMARY KEY REFERENCES listings(id),unit TEXT NOT NULL CHECK(unit IN ('hour','day')));
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
