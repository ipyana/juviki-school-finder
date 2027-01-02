# Deploying on the VPS behind the shared Traefik proxy

This server already runs Traefik on ports 80/443 and another PostgreSQL on `127.0.0.1:5432`,
so the default `--profile server` setup (Caddy + published Postgres port) is not used here.

## One-time setup

1. Clone the repository (branch `main`) into `/opt/juviki-school-finder`.
2. Create `/opt/juviki-school-finder/.env` (owner-only permissions) with:

   ```env
   POSTGRES_PASSWORD=<openssl rand -hex 32>
   BETTER_AUTH_SECRET=<openssl rand -base64 32>
   PORTAL_URL=https://portal.juvikischools.ac.tz
   TRUSTED_ORIGINS=
   ROOT_DOMAIN=juvikischools.ac.tz
   ```

3. At Cloudflare DNS, add `A` records pointing at the VPS IP for:
   `@`, `www`, `riverside`, `juviki`, `portal`, `admin`, `apply` (DNS-only first so Traefik can
   complete the HTTP-01 challenge; if proxied later, use SSL/TLS **Full (strict)**).
4. Install the Traefik route:

   ```sh
   cp deploy/vps/traefik.yml /etc/traefik/dynamic/juviki.yml
   ```

5. Start the database, migrations, app and nightly backup (do not pass `--profile server`):

   ```sh
   mkdir -p backups
   docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml \
     up -d --build db migrate site portal backup
   ```

6. Create the super admin account:

   ```sh
   docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml \
     run --rm tools bun run admin:create -- --email you@example.com --name "Your Name" --password '...'
   ```

## Updating

```sh
cd /opt/juviki-school-finder
git pull
docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml \
  up -d --build db migrate site portal backup
```

Migrations run automatically before the website and portal restart. `.env` is not in git, so
`git pull` never touches it.

Once backups outside the server are set up, add `offsite-backup` to the end of that command.

## Locked out of two-step sign-in

If a super admin gets no code by email or SMS and has no backup codes left, turn two-step sign-in off for
them. Their password stays the same; they can turn it on again under Settings › Account. `--build`
makes sure the command comes from the current code.

```sh
cd /opt/juviki-school-finder
docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml \
  run --rm --build tools bun run admin:two-step-off -- --email you@example.com
```

A forgotten password is separate: reset it with the `admin:create` command above.

## Backups outside the server

`backup` only writes database dumps to `./backups` on this same server. To also save the database
and the uploaded photos somewhere else every night, follow
[deploy/offsite-backup/README.md](../offsite-backup/README.md), which also covers restoring.

## Moving the server from the old branch to `main` (once)

The server was first set up from `claude/project-thread-5j09l6`. Switch it to `main` like this.
Always check out `origin/main` fresh: an old local `main` may still track `.env` from the
Lovable days, and switching to it would overwrite or delete the server's `.env`.

```sh
cd /opt/juviki-school-finder
cp .env ~/juviki.env.backup            # safety copy, outside the repo
git fetch origin
git checkout -B main origin/main       # fresh main from GitHub, never a stale local one
git branch --set-upstream-to=origin/main main
diff -q .env ~/juviki.env.backup || cp ~/juviki.env.backup .env
```

Then add the portal settings:

1. In `.env`, replace `BETTER_AUTH_URL=...` with `PORTAL_URL=https://portal.juvikischools.ac.tz`.
2. Copy the new Traefik routes: `cp deploy/vps/traefik.yml /etc/traefik/dynamic/juviki.yml`
3. Start everything, portal included (command under Updating).
4. Open https://portal.juvikischools.ac.tz and sign in with your existing staff account.
   The old staff page on the website now forwards there.

This copy drops any router added for a new school (next section), so put those back afterwards.

## Giving a new school its own address

A school added in the portal works at `https://juvikischools.ac.tz/<school>` as soon as it is
published, with nothing to do here. `https://<school>.juvikischools.ac.tz` is optional, once per
school. The same steps, filled in, are in the portal under Website › Schools, in the school's panel.

1. At Cloudflare DNS, add an `A` record named `<school>` with the same IP as `riverside`, DNS-only.
2. In `/etc/traefik/dynamic/juviki.yml`, add a router `juviki-site-<school>`: a copy of
   `juviki-riverside` with the rule ``Host(`<school>.juvikischools.ac.tz`)``.
   Copy the file to `/root` first,
   not into the folder Traefik reads. Traefik picks the change up by itself and gets the certificate. Change nothing else.
3. In the portal press **Check and use this address**. It switches only if the address works.
4. Back at Cloudflare, set the record to Proxied.

There is no wildcard router because Traefik's HTTP-01 challenge can't get wildcard certificates.

## Local smoke test on the VPS

```sh
curl -sS -o /dev/null -w '%{http_code}\n' -H 'Host: juvikischools.ac.tz' http://127.0.0.1:8080/
docker exec juviki_portal node -e "fetch('http://localhost:8080/sign-in').then((r) => console.log(r.status))"
```
