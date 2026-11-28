BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL,
 duration_minutes integer NOT NULL CHECK(duration_minutes BETWEEN 5 AND 480),
 buffer_before integer NOT NULL DEFAULT 0 CHECK(buffer_before BETWEEN 0 AND 120),
 buffer_after integer NOT NULL DEFAULT 0 CHECK(buffer_after BETWEEN 0 AND 120),
 price_cents integer NOT NULL CHECK(price_cents >= 0),
 active boolean NOT NULL DEFAULT false
);
CREATE TABLE resources (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL
);
CREATE TABLE weekly_hours (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 resource_id uuid NOT NULL REFERENCES resources(id),
 weekday integer NOT NULL CHECK(weekday BETWEEN 1 AND 7),
 opens_at time NOT NULL,
 closes_at time NOT NULL,
 CHECK(opens_at < closes_at)
);
CREATE TABLE schedule_exceptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 resource_id uuid NOT NULL REFERENCES resources(id),
 blocked tstzrange NOT NULL CHECK(NOT isempty(blocked))
);
CREATE TABLE appointments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 resource_id uuid NOT NULL REFERENCES resources(id),
 service_id uuid NOT NULL REFERENCES services(id),
 starts_at timestamptz NOT NULL,
 ends_at timestamptz NOT NULL,
 occupied tstzrange NOT NULL,
 status text NOT NULL DEFAULT 'confirmed' CHECK(status IN ('confirmed','cancelled','completed','no_show')),
 contact_name text NOT NULL,
 contact_email text NOT NULL,
 idempotency_key uuid UNIQUE NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(starts_at < ends_at),
 CHECK(occupied @> tstzrange(starts_at,ends_at,'[)')),
 EXCLUDE USING gist (resource_id WITH =, occupied WITH &&) WHERE (status <> 'cancelled')
);
CREATE TABLE appointment_tokens (
 token_hash bytea PRIMARY KEY,
 appointment_id uuid NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL,
 used_at timestamptz
);
CREATE TABLE notification_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 appointment_id uuid NOT NULL REFERENCES appointments(id),
 kind text NOT NULL,
 dedupe_key text UNIQUE NOT NULL,
 run_at timestamptz NOT NULL,
 sent_at timestamptz,
 attempts integer NOT NULL DEFAULT 0
);
COMMIT;
