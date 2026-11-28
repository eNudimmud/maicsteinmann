ALTER TABLE admin_sessions
 ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
 ADD COLUMN state text NOT NULL DEFAULT 'active' CHECK (state IN ('pending_mfa', 'pending_enrollment', 'pending_recovery_ack', 'active'));
CREATE INDEX admin_sessions_admin ON admin_sessions (admin_id);
ALTER TABLE admin_accounts
 ADD COLUMN totp_secret text,
 ADD COLUMN totp_enabled boolean NOT NULL DEFAULT false,
 ADD COLUMN totp_confirmed_at timestamptz,
 ADD COLUMN totp_last_step bigint,
 ADD COLUMN recovery_pending text;
CREATE TABLE admin_recovery_codes (
 code_hash bytea PRIMARY KEY,
 admin_id uuid NOT NULL REFERENCES admin_accounts (id) ON DELETE CASCADE,
 used_at timestamptz
);
CREATE INDEX admin_recovery_codes_admin ON admin_recovery_codes (admin_id);
CREATE TABLE admin_audit_log (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 admin_id uuid REFERENCES admin_accounts (id) ON DELETE SET NULL,
 action text NOT NULL CHECK (action IN (
  'login_failure',
  'login_rate_limited',
  'login_password_ok',
  'mfa_failure',
  'mfa_success',
  'mfa_enrolled',
  'recovery_codes_acknowledged',
  'recovery_code_used',
  'logout',
  'sessions_revoked'
 )),
 metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata) = 'object'),
 ip_hash bytea,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_log_created_at ON admin_audit_log (created_at);
