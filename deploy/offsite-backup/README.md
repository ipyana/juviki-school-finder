# Backups outside the server

The `offsite-backup` container saves the whole database and every uploaded photo to storage
outside the server at 03:00 East Africa Time each night, and once whenever it starts. Everything is
encrypted before it leaves the server, so the storage company cannot read it. It keeps one
backup for each of the last 14 days, deletes older ones, and only uploads what changed. The older
`backup` container still writes its own dumps to `./backups` on the server.

It uses [restic](https://restic.net) and any S3-compatible storage. The steps below use
Cloudflare R2.

On the VPS, run this once per terminal session so the commands below stay short:

```sh
cd /opt/juviki-school-finder
alias dc='docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml'
```

## Set it up (once)

1. In the Cloudflare dashboard, open **R2 object storage** and select **Create bucket**. Name it
   `juviki-backups`. New buckets are private; leave it that way.
2. On the R2 overview page, next to **API Tokens**, select **Manage**, then
   **Create Account API token**. Choose **Object Read & Write** and **Apply to specific buckets
   only**, and pick `juviki-backups`. Keep the page open: the secret is shown only once.
3. Make the encryption password on the VPS with `openssl rand -hex 32`.
   **Save it, with the two R2 keys and the repository address, in a password manager or on paper,
   away from the server.** If the server is lost and the password with it, nobody can open the
   backups.
4. On the VPS, add these to `.env` yourself (never in chat or in a prompt):

   ```env
   OFFSITE_REPOSITORY=s3:https://<account id>.r2.cloudflarestorage.com/juviki-backups
   OFFSITE_ACCESS_KEY_ID=<access key id>
   OFFSITE_SECRET_ACCESS_KEY=<secret access key>
   OFFSITE_PASSWORD=<the password from step 3>
   ```

5. Start it, and watch the first backup until it says `Backup finished` (Ctrl+C stops watching):

   ```sh
   dc up -d --build offsite-backup
   dc logs -f offsite-backup
   ```

Later updates: add `offsite-backup` to the end of the usual `up -d --build ...` command.

With another provider, use its S3 address and keys, and set `OFFSITE_REGION` if it has regions.

## Change the time or how long backups are kept

Add any of these to `.env` (the values shown are the defaults), then run
`dc up -d offsite-backup`:

```env
OFFSITE_BACKUP_TIME=03:00   # East Africa Time, 24-hour clock
OFFSITE_KEEP_DAILY=14       # the newest backup of each of the last 14 days
OFFSITE_KEEP_WEEKLY=0       # also keep the newest backup of each of this many weeks; 0 for none
OFFSITE_KEEP_MONTHLY=0      # the same for months
```

Old backups are deleted only after a new one has been saved, so if backups stop working, the last
good ones stay. Lowering a number deletes the extra backups at the next run, for good.

## Check on it

```sh
dc ps offsite-backup                       # "healthy": the last backup is under 26 hours old
dc run --rm offsite-backup offsite list    # every saved backup
dc run --rm offsite-backup offsite now     # back up right now
```

If a backup fails, the log says `BACKUP FAILED` with the reason above it, and it tries again every
hour. After two failures in a row, or 27 hours without a good backup, the portal emails the super
admins once (Providers › Email templates › Backup failed). It can't when the server or the portal
itself is down, and it doesn't watch the `backup` container's own dumps in `./backups`.

## Restore

Fetching a backup changes nothing on the live site:

```sh
dc run --rm offsite-backup offsite restore          # the newest, or add an ID from "offsite list"
ls restore                                          # juviki.sql and uploads
```

**The next commands replace the live database** with the one from the backup. Anything saved
since that backup is lost.

```sh
dc stop site portal
dc exec -T db dropdb -U juviki --force juviki
dc exec -T db createdb -U juviki juviki
dc exec -T db psql -U juviki juviki -q -v ON_ERROR_STOP=1 --single-transaction < restore/juviki.sql
dc up -d migrate site portal
dc cp -a restore/uploads/. portal:/app/data/uploads   # puts back missing photos, deletes none
```

Afterwards, delete what is inside the `restore` folder: it holds parents' details.

On a brand new server: clone the repository, create `.env` with new `POSTGRES_PASSWORD` and
`BETTER_AUTH_SECRET` values (see `deploy/vps/README.md`) plus the four saved `OFFSITE_` values, run
`dc up -d --build db migrate site portal`, then do all of the above. Start `offsite-backup` only
after the restore.
