#!/usr/bin/env bash
# Pull a backup of the production database into ./backups.
# Usage: PROD_DATABASE_URL=postgresql://... ./scripts/db-backup.sh [output-file]
set -euo pipefail

cd "$(dirname "$0")/.."
[ -f .env ] && { set -a; . ./.env; set +a; }

: "${PROD_DATABASE_URL:?Set PROD_DATABASE_URL (prod db connection string)}"
# Prisma URLs may carry ?schema=name, which libpq tools reject: extract it and strip it
PRISMA_SCHEMA=$(printf '%s' "$PROD_DATABASE_URL" | sed -n 's/.*[?&]schema=\([^&]*\).*/\1/p')
PROD_DATABASE_URL=$(printf '%s' "$PROD_DATABASE_URL" | sed -E 's/([?&])schema=[^&]*&?/\1/; s/[?&]$//')
command -v pg_dump >/dev/null || { echo "pg_dump not found (install PostgreSQL client tools)" >&2; exit 1; }

mkdir -p backups
OUT="${1:-backups/prod-$(date +%Y%m%d-%H%M%S).dump}"

# custom format (-Fc): compressed, restorable with pg_restore
pg_dump "$PROD_DATABASE_URL" ${PRISMA_SCHEMA:+--schema="$PRISMA_SCHEMA"} --format=custom --no-owner --no-privileges --file="$OUT"
echo "Backup written to $OUT"
