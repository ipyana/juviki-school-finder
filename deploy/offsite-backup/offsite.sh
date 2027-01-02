#!/bin/sh
# Copies the database and the uploaded photos to storage outside the server, encrypted.
#   offsite schedule        back up now, then every night (what the container runs)
#   offsite now             back up once
#   offsite list            show the saved backups
#   offsite restore [id]    fetch a backup (default: the newest) into /restore
#   offsite health          succeed if the last backup is recent (Docker health check)
# See deploy/offsite-backup/README.md.
set -eu

BACKUP_TIME="${BACKUP_TIME:-03:00}"
SOURCE=/source              # /source/uploads is the photos volume, read-only
DUMP="$SOURCE/juviki.sql"
STAMP=/tmp/last-success
HOST=juviki                 # a fixed name, so a recreated container continues the same history

log() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }

# Notes in the database how it went, for the portal, which emails the super admins when backups stop
# working. Table "backup_status" in packages/core/src/db/schema.ts. Never makes a backup fail.
report() {
  case "$1" in
    good) set_to="last_success_at = now(), failing_since = null, alerted_at = null" ;;
    bad) set_to="last_failed_at = now(), failing_since = coalesce(backup_status.failing_since, now())" ;;
  esac
  PGCONNECT_TIMEOUT=10 psql -qX -v ON_ERROR_STOP=1 \
    -c "insert into backup_status (name) values ('offsite') on conflict do nothing" \
    -c "update backup_status set $set_to where name = 'offsite'" \
    || log "Could not note this in the database, so the portal doesn't know"
}

missing_settings() {
  for name in RESTIC_REPOSITORY RESTIC_PASSWORD AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY; do
    eval "value=\${$name:-}"
    [ -n "$value" ] || echo "$name"
  done
}

require_settings() {
  missing=$(missing_settings | tr '\n' ' ')
  [ -z "$missing" ] && return
  log "Not set up yet. Missing in .env (with the OFFSITE_ names): $missing"
  return 1
}

# Creates the encrypted store on the very first run only. Any other problem (wrong key, wrong
# password, no network) must stop here, never start a second, empty store.
ensure_repository() {
  code=0
  restic cat config >/dev/null || code=$?
  [ "$code" -eq 0 ] && return
  [ "$code" -eq 10 ] || return "$code"
  log "First run: creating the encrypted store"
  restic init
}

backup() {
  # Written for running on its own process (see "now"), so any failing step ends it.
  trap 'rm -f "$DUMP"' EXIT
  umask 077
  require_settings
  # One backup at a time, also across containers (they share this folder). Two first runs at once
  # would each create a store in the same place and ruin it.
  exec 9>/root/.cache/restic/offsite.lock
  flock 9
  ensure_repository
  restic unlock             # clears locks left by a run that was cut off; live ones stay

  log "Saving the database"
  pg_dump --no-owner --file="$DUMP"

  log "Sending the database and photos"
  cd "$SOURCE"
  restic backup --host "$HOST" juviki.sql uploads
  restic forget --host "$HOST" --prune \
    --keep-daily "${KEEP_DAILY:-14}" --keep-weekly "${KEEP_WEEKLY:-0}" --keep-monthly "${KEEP_MONTHLY:-0}"

  # Once a week, also read part of the stored data back to prove it is intact.
  if [ "$(date +%u)" = 7 ]; then restic check --read-data-subset=10%; else restic check; fi

  touch "$STAMP"
  report good
  log "Backup finished"
}

seconds_until_next() {
  now=$(date +%s)
  next=$(date -d "$(date +%Y-%m-%d) $BACKUP_TIME" +%s)
  [ "$next" -gt "$now" ] || next=$((next + 86400))
  echo $((next - now))
}

schedule() {
  seconds_until_next >/dev/null   # a badly written BACKUP_TIME fails at once
  while true; do
    if "$0" now; then
      wait=$(seconds_until_next)
      log "Next backup at $BACKUP_TIME"
    else
      wait=3600
      log "BACKUP FAILED. Trying again in one hour."
      report bad
    fi
    sleep "$wait"
  done
}

restore() {
  require_settings
  if [ -n "$(ls -A /restore)" ]; then
    log "The restore folder is not empty. Move its contents away first."
    return 1
  fi
  restic restore "${1:-latest}" --host "$HOST" --target /restore
  log "Done: juviki.sql (database) and uploads (photos) are in the restore folder"
}

case "${1:-}" in
  schedule) schedule ;;
  now) backup ;;
  list) require_settings && restic snapshots --host "$HOST" ;;
  restore) restore "${2:-}" ;;
  # 26 hours: one night plus room for a slow run or a retry.
  health) [ -n "$(find "$STAMP" -mmin -1560 2>/dev/null)" ] ;;
  *) sed -n '2,7s/^# \{0,1\}//p' "$0"; exit 2 ;;
esac
