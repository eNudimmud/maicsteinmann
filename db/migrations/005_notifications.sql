ALTER TABLE notification_outbox ADD COLUMN last_error text;
ALTER TABLE booking_settings ADD COLUMN retention_days integer CHECK (retention_days IS NULL OR retention_days BETWEEN 1 AND 3650);
