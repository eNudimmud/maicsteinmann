#!/bin/sh
set -eu
: "${MIGRATION_DB_USER:?MIGRATION_DB_USER required}"
: "${MIGRATION_DB_PASSWORD:?MIGRATION_DB_PASSWORD required}"
: "${APP_DB_USER:?APP_DB_USER required}"
: "${APP_DB_PASSWORD:?APP_DB_PASSWORD required}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v mig_user="$MIGRATION_DB_USER" \
  -v mig_pass="$MIGRATION_DB_PASSWORD" \
  -v app_user="$APP_DB_USER" \
  -v app_pass="$APP_DB_PASSWORD" <<'SQL'
CREATE EXTENSION IF NOT EXISTS btree_gist;
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE', :'mig_user', :'mig_pass') \gexec
SELECT format('CREATE ROLE %I LOGIN PASSWORD %L NOSUPERUSER NOCREATEDB NOCREATEROLE', :'app_user', :'app_pass') \gexec
SELECT format('GRANT CONNECT, CREATE ON DATABASE %I TO %I', current_database(), :'mig_user') \gexec
SELECT format('GRANT USAGE, CREATE ON SCHEMA public TO %I', :'mig_user') \gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), :'app_user') \gexec
SELECT format('GRANT USAGE ON SCHEMA public TO %I', :'app_user') \gexec
SQL
