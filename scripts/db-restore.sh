#!/usr/bin/env bash
# Restore a backup file into the backup database.
# Usage: BACKUP_DATABASE_URL=postgresql://... ./scripts/db-restore.sh <backup-file>
# WARNING: existing objects in the target database are dropped (--clean).
set -euo pipefail

cd "$(dirname "$0")/.."
[ -f .env ] && { set -a; . ./.env; set +a; }

: "${BACKUP_DATABASE_URL:?Set BACKUP_DATABASE_URL (backup db connection string)}"
# Strip Prisma's ?schema=name, which libpq tools reject
BACKUP_DATABASE_URL=$(printf '%s' "$BACKUP_DATABASE_URL" | sed -E 's/([?&])schema=[^&]*&?/\1/; s/[?&]$//')
FILE="${1:-}"
[ -n "$FILE" ] && [ -f "$FILE" ] || { echo "Usage: $0 <backup-file>" >&2; exit 1; }
command -v pg_restore >/dev/null || { echo "pg_restore not found (install PostgreSQL client tools)" >&2; exit 1; }

# Safety: never restore into the prod database
if [ -n "${PROD_DATABASE_URL:-}" ] && [ "$PROD_DATABASE_URL" = "$BACKUP_DATABASE_URL" ]; then
  echo "Refusing: BACKUP_DATABASE_URL equals PROD_DATABASE_URL" >&2; exit 1
fi

pg_restore --dbname="$BACKUP_DATABASE_URL" --clean --if-exists --no-owner --no-privileges --single-transaction "$FILE"
echo "Restored $FILE"
