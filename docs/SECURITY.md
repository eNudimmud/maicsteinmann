# Security gates
Local authentication foundation only; do not expose admin until login rate limits, CSRF, secure cookies, MFA, session revocation and integration tests are complete. Session tokens are random, stored as SHA-256 hashes and expire after eight hours. Passwords use scrypt with random salt.
Use a separate least-privilege database runtime role before production. Backups encrypted and off-host; restore drills required. No real client data in development or CI.
Open items: dependency lockfile and audit, origin checks, administrator recovery, retention, security review, deployment secrets, SMTP and incident procedures.
