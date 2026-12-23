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

## Work on your Mac with VS Code

One-time setup:

1. Install [VS Code](https://code.visualstudio.com/), [Docker Desktop for Mac](https://www.docker.com/products/docker-desktop/)
   (start it once so the whale icon shows in the menu bar) and Bun:
   `curl -fsSL https://bun.sh/install | bash`. Git comes with `xcode-select --install`.
2. Get the code and open it:
   ```sh
   git clone https://github.com/ipyana/juviki-school-finder.git
   cd juviki-school-finder
   code .
   ```
   VS Code offers the recommended extensions; accept them.
3. In VS Code's terminal (Terminal > New Terminal):
   ```sh
   cp .env.example .env     # then set the two passwords in .env (see below)
   bun install
   bun run setup            # starts PostgreSQL in Docker and creates the tables
   bun run admin:create -- --email you@example.com --name "Your Name" --password 'test-password'
   ```
   In `.env`, give `POSTGRES_PASSWORD` any value, use the same value in `DATABASE_URL`, and set
   `BETTER_AUTH_SECRET` to the output of `openssl rand -base64 32`.

Every day:

```sh
bun run db:start   # if Docker Desktop was restarted
bun run dev        # the site, reloading as you edit
```

- Main site: http://localhost:8080 · Riverside: http://localhost:8080/riverside ·
  Makambako: http://localhost:8080/makambako · Staff: http://localhost:8080/auth
- Locally the schools open under /riverside and /makambako; the subdomains only work on the
  real domain.
- Forms, staff sign-in, photo uploads and fees all save to the local database, separate from
  the live site. Uploaded photos go in `data/uploads`.
- To start again with an empty database: `docker compose down -v && bun run setup`.
- `bun run test` runs the tests; `bun run build` checks the production build.

To try the exact production setup instead (built site in Docker, no live reloading):
`docker compose up --build` and open http://localhost:8080.

After changing `src/server/db/schema.ts`, run `bun run db:generate` and commit the new file in
`db/migrations/`; `bun run db:migrate` applies it locally.
