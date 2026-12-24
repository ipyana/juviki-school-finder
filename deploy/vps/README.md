# Deploying on the VPS behind the shared Traefik proxy

This server already runs Traefik on ports 80/443 and another PostgreSQL on `127.0.0.1:5432`,
so the default `--profile server` setup (Caddy + published Postgres port) is not used here.

## One-time setup

1. Clone the deployment branch into `/opt/juviki-school-finder`.
2. Create `/opt/juviki-school-finder/.env` (owner-only permissions) with:

   ```env
   POSTGRES_PASSWORD=<openssl rand -hex 32>
   BETTER_AUTH_SECRET=<openssl rand -base64 32>
   BETTER_AUTH_URL=https://juvikischools.ac.tz
   TRUSTED_ORIGINS=
   ROOT_DOMAIN=juvikischools.ac.tz
   ```

3. At Cloudflare DNS, add `A` records pointing at the VPS IP for:
   `@`, `www`, `riverside`, `makambako`, `admin`, `apply` (DNS-only first so Traefik can
   complete the HTTP-01 challenge; if proxied later, use SSL/TLS **Full (strict)**).
4. Install the Traefik route:

   ```sh
   cp deploy/vps/traefik.yml /etc/traefik/dynamic/juviki.yml
   ```

5. Start the database, migrations, app and nightly backup (do not pass `--profile server`):

   ```sh
   mkdir -p backups
   docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml \
     up -d --build db migrate site backup
   ```

6. Create the super admin account:

   ```sh
   docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml \
     run --rm tools bun run admin:create -- --email you@example.com --name "Your Name" --password '...'
   ```

## Updating

```sh
git pull
docker compose -f docker-compose.yml -f deploy/vps/docker-compose.vps.yml \
  up -d --build db migrate site backup
```

Migrations run automatically before the site restarts.

## Local smoke test on the VPS

```sh
curl -sS -o /dev/null -w '%{http_code}\n' -H 'Host: juvikischools.ac.tz' http://127.0.0.1:8080/
```
