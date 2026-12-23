# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## How it runs

The site, its PostgreSQL database, logins and uploaded photos all run on your own machine.
Nothing depends on Lovable Cloud.

| Piece | What |
| --- | --- |
| App | TanStack Start, served by Node |
| Database | PostgreSQL 17; tables in `src/server/db/schema.ts`, migrations in `db/migrations/` |
| Logins | Better Auth (staff accounts only; no self sign-up) |
| Photos | Files in the `uploads` volume, served at `/media/...` |
| HTTPS | Caddy, for the main domain and every school subdomain |
| Backups | A nightly database dump into `./backups`, kept 30 days |

## Run it on your own PC with Docker

```sh
cp .env.example .env          # then set POSTGRES_PASSWORD and BETTER_AUTH_SECRET
docker compose up --build
```

Open http://localhost:8080. The first start creates the database tables. Make your staff account:

```sh
docker compose run --rm tools bun run admin:create -- --email you@example.com --name "Your Name" --password 'a-long-password'
```

Then sign in at http://localhost:8080/auth. Run the same command again to reset a password.

## Put it on the server (Contabo VPS, DNS at Cloudflare)

1. Install Docker on the server (Ubuntu: `curl -fsSL https://get.docker.com | sh`).
2. Clone this repository, `cp .env.example .env`, and fill it in:
   - `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET`: long random strings (`openssl rand -base64 32`).
   - `BETTER_AUTH_URL=https://juvikischools.ac.tz`
   - `TRUSTED_ORIGINS` can stay empty: every juvikischools.ac.tz subdomain is trusted already.
3. In Cloudflare DNS, add `A` records pointing at the server's IP for `@`, `www`, `riverside`,
   `makambako`, `admin` and `apply`. Set them to **DNS only** (grey cloud) for the first start so
   Caddy can get its certificates. If you turn the orange cloud on afterwards, set Cloudflare's
   SSL mode to **Full (strict)**.
4. Open ports 80 and 443 on the server's firewall.
5. Start everything: `docker compose --profile server up -d --build`
6. Create the super admin accounts with the `admin:create` command above.
7. Copy the old data across (next section).

To update after new code is merged: `git pull && docker compose --profile server up -d --build`.
New database migrations run automatically before the site starts.

**Backups:** dumps land in `./backups`. Copy that folder, and the `uploads` volume, off the
server regularly (for example with `rclone` to cloud storage). Restore a dump with
`gunzip -c backups/daily/<file>.sql.gz | docker compose exec -T db psql -U juviki juviki`.

## Copy the data out of Lovable Cloud

1. In Lovable, open Cloud, then each table, and export it as CSV: `enquiries`, `applications`,
   `news_posts`, `fee_items`, `gallery_photos`, `school_content`. Save them in a folder named
   `import` next to `docker-compose.yml`.
2. Download the files in the `school-photos` storage bucket into `import/school-photos/`,
   keeping their folders (for example `import/school-photos/riverside/...`).
3. Run `docker compose run --rm tools bun run import:lovable -- --from /app/import`.

It can be run again safely; rows already copied are skipped. Staff passwords can't be exported,
so create each staff account again with `admin:create`.

## Developing without Docker

With PostgreSQL running locally and `DATABASE_URL` set in `.env`:

```sh
bun install
bun run db:migrate
bun run dev
```

After changing `src/server/db/schema.ts`, run `bun run db:generate` and commit the new file in
`db/migrations/`.
