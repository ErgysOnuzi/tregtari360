BEGIN;
SET LOCAL search_path=t360_private,pg_catalog;
CREATE TABLE IF NOT EXISTS transfer_instructions(user_id BIGINT PRIMARY KEY REFERENCES users(id),beneficiary TEXT NOT NULL,bank TEXT NOT NULL,account TEXT NOT NULL,updated BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS order_transfers(order_id BIGINT PRIMARY KEY REFERENCES orders(id),beneficiary TEXT NOT NULL,bank TEXT NOT NULL,account TEXT NOT NULL,reference TEXT NOT NULL UNIQUE,amount BIGINT NOT NULL CHECK(amount>0),state TEXT NOT NULL CHECK(state IN ('awaiting','reported','confirmed','rejected')),reported_at BIGINT,confirmed_at BIGINT,updated BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS platform_transfer_settings(id INTEGER PRIMARY KEY CHECK(id=1),beneficiary TEXT NOT NULL,bank TEXT NOT NULL,account TEXT NOT NULL,updated BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS billing_transfers(request_id BIGINT PRIMARY KEY REFERENCES billing_requests(id),beneficiary TEXT NOT NULL,bank TEXT NOT NULL,account TEXT NOT NULL,reference TEXT NOT NULL UNIQUE,amount BIGINT NOT NULL CHECK(amount>0),state TEXT NOT NULL CHECK(state IN ('awaiting','reported','confirmed','rejected')),reported_at BIGINT,confirmed_at BIGINT,updated BIGINT NOT NULL);
REVOKE ALL ON ALL TABLES IN SCHEMA t360_private FROM PUBLIC;
COMMIT;
