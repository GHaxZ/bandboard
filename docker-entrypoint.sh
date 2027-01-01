#!/bin/sh
set -eu
umask 077

DATA_DIR="${DATA_DIR:-/app/data}"
export DATABASE_PATH="${DATABASE_PATH:-$DATA_DIR/sqlite.db}"
BACKUP_ROOT="${BACKUP_DIR:-/app/backups}"
KEEP="${BACKUP_KEEP:-10}"
UPLOADS_DIR="${UPLOAD_DIR:-/app/uploads}"
case "$KEEP" in ''|*[!0-9]*) echo 'BACKUP_KEEP must be an integer' >&2; exit 1;; esac
[ "$KEEP" -le 100 ] || { echo 'BACKUP_KEEP must be at most 100' >&2; exit 1; }
mkdir -p "$DATA_DIR" "$BACKUP_ROOT" "$UPLOADS_DIR"
chmod 700 "$DATA_DIR" "$BACKUP_ROOT" "$UPLOADS_DIR"
# Existing installations may have files created before restrictive permissions.
find "$DATA_DIR" "$UPLOADS_DIR" -type f -exec chmod 600 {} +

if [ -z "${APP_ORIGIN:-}" ]; then
  echo 'Warning: APP_ORIGIN is not set. Set it to the address members open, such as https://band.example.com.' >&2
fi
if [ "${REGISTRATION_MODE:-invite}" = invite ] && [ -n "${BAND_SECRET:-}" ] && [ "${#BAND_SECRET}" -lt 16 ]; then
  echo 'Warning: BAND_SECRET is short enough to guess. Use at least 16 random characters, or set REGISTRATION_MODE=closed.' >&2
fi

# Keep a copy from before the app migrates the database. A failed backup stops
# the start, so an upgrade never runs without one.
node scripts/backup.mjs --boot
# Daily backups while the app runs. They stay root-only, out of the app's reach.
if [ "$KEEP" -gt 0 ] && [ "$*" = 'node server.js' ]; then
  node scripts/backup.mjs --watch &
fi

chown -R node:node "$DATA_DIR" "$UPLOADS_DIR"
exec setpriv --reuid=node --regid=node --init-groups "$@"
