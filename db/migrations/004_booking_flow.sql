ALTER TABLE appointments ALTER COLUMN contact_email DROP NOT NULL;
ALTER TABLE appointments ADD COLUMN contact_phone text;
ALTER TABLE appointments ADD CONSTRAINT appointments_phone_shape CHECK (contact_phone IS NULL OR char_length(btrim(contact_phone)) BETWEEN 8 AND 30);
ALTER TABLE appointments ADD CONSTRAINT appointments_email_shape CHECK (contact_email IS NULL OR position('@' in contact_email) > 1);
ALTER TABLE services ADD COLUMN needs_confirmation boolean NOT NULL DEFAULT false;
ALTER TABLE schedule_exceptions ADD COLUMN kind text NOT NULL DEFAULT 'closure' CHECK (kind IN ('vacation', 'pause', 'closure'));
ALTER TABLE notification_outbox ALTER COLUMN appointment_id DROP NOT NULL;
ALTER TABLE notification_outbox ADD COLUMN payload jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE appointment_tokens ADD COLUMN token_encrypted text;
CREATE TABLE booking_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK (id),
 min_lead_minutes integer NOT NULL DEFAULT 0 CHECK (min_lead_minutes BETWEEN 0 AND 10080),
 max_horizon_days integer NOT NULL DEFAULT 90 CHECK (max_horizon_days BETWEEN 1 AND 365),
 email_required boolean NOT NULL DEFAULT false,
 location_label text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE waitlist_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 service_id uuid NOT NULL REFERENCES services (id),
 resource_id uuid NOT NULL REFERENCES resources (id),
 contact_name text NOT NULL,
 contact_phone text NOT NULL,
 contact_email text,
 status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'closed')),
 created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO resources (id, name) VALUES ('00000000-0000-4000-8000-000000000001', 'Cabinet');
INSERT INTO services (id, name, duration_minutes, buffer_before, buffer_after, price_cents, active, needs_confirmation)
VALUES ('00000000-0000-4000-8000-000000000002', 'Séance de Shiatsu', 60, 0, 0, 12000, true, true);
INSERT INTO booking_settings (id, location_label) VALUES (true, 'En Condémine 17, 1315 La Sarraz');
DO $$
DECLARE constraint_name text;
BEGIN
 SELECT conname INTO constraint_name FROM pg_constraint
 WHERE conrelid = 'admin_audit_log'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%action%';
 EXECUTE format('ALTER TABLE admin_audit_log DROP CONSTRAINT %I', constraint_name);
 ALTER TABLE admin_audit_log ADD CONSTRAINT admin_audit_log_action_check CHECK (action IN (
  'login_failure', 'login_rate_limited', 'login_password_ok', 'mfa_failure', 'mfa_success', 'mfa_enrolled',
  'recovery_codes_acknowledged', 'recovery_code_used', 'logout', 'sessions_revoked',
  'appointment_cancelled', 'service_updated', 'schedule_updated'
 ));
END $$;
