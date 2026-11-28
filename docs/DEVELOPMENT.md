# Development
Install Node 22 and Docker Compose. Copy .env.example to .env and replace the password. Run docker compose up --build. Preview: http://localhost:3000; health: /api/health (application only).
Initial SQL draft: docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < db/migrations/001_booking.sql
Run only once on a fresh database; a versioned migration runner is still required. No real patient data.
CI currently uses npm install; generate and commit a verified lockfile then switch to npm ci. Package versions, build and SQL must be verified before claiming reproducibility. No production deployment yet.
