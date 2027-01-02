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

Two apps share one PostgreSQL database, all on your own server:

| Folder             | App                                                                                                    | Address                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| `src/` (top level) | Public website: school pages and the enquiry and application forms. No sign-in.                        | juvikischools.ac.tz, riverside., juviki. |
| `apps/portal/`     | Staff portal: website content, applications, enquiries; staff profiles, users and school records next. | portal.juvikischools.ac.tz               |
| `packages/core/`   | Shared by both: database tables and migrations, roles, login settings, photo storage.                  |                                          |

| Piece    | What                                                                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database | PostgreSQL 17; tables in `packages/core/src/db/schema.ts`, migrations in `packages/core/migrations/`                                                                         |
| Logins   | Better Auth, in the portal only (staff accounts; no self sign-up)                                                                                                            |
| Photos   | Files in the `uploads` volume: the portal uploads them into each site's photo library, the website serves the ones published content uses at `/media/...`                    |
| HTTPS    | Traefik on the VPS (see `deploy/vps/`), or Caddy elsewhere                                                                                                                   |
| Backups  | A nightly database dump into `./backups`, kept 30 days; and, once set up, an encrypted nightly copy of the database and photos outside the server (`deploy/offsite-backup/`) |

## Run it on your own PC with Docker

```sh
cp .env.example .env          # then set POSTGRES_PASSWORD and BETTER_AUTH_SECRET
docker compose up --build
```

Open http://localhost:8080 (website) and http://localhost:8081 (portal). The first start creates
the database tables. Make your staff account:

```sh
docker compose run --rm tools bun run admin:create -- --email you@example.com --name "Your Name" --password 'a-long-password'
```

Then sign in at http://localhost:8081. Run the same command again to reset a password.

## Put it on the server (Contabo VPS, DNS at Cloudflare)

1. Install Docker on the server (Ubuntu: `curl -fsSL https://get.docker.com | sh`).
2. Clone this repository, `cp .env.example .env`, and fill it in:
   - `POSTGRES_PASSWORD` and `BETTER_AUTH_SECRET`: long random strings (`openssl rand -base64 32`).
   - `PORTAL_URL=https://portal.juvikischools.ac.tz`
   - `TRUSTED_ORIGINS` can stay empty: every juvikischools.ac.tz subdomain is trusted already.
3. In Cloudflare DNS, add `A` records pointing at the server's IP for `@`, `www`, `riverside`,
   `juviki`, `portal`, `admin` and `apply`. Set them to **DNS only** (grey cloud) for the first start so
   Caddy can get its certificates. If you turn the orange cloud on afterwards, set Cloudflare's
   SSL mode to **Full (strict)**.
4. Open ports 80 and 443 on the server's firewall.
5. Start everything: `docker compose --profile server up -d --build`
6. Create the first super admin with the `admin:create` command above. Everyone else is invited
   from the portal (Settings › Users and roles).
7. Copy the old data across (next section).

**Email:** a super admin adds the mail server in the portal under Providers › Email, sends a test
and switches between providers there; nothing goes in `.env`. Passwords are stored encrypted with
a key made from `BETTER_AUTH_SECRET`, so if that changes, type them again. The wording of each
email is under Providers › Email templates. Until a provider is added, inviting someone shows a
link to send them yourself, and a forgotten password is reset with the `admin:create` command.

**SMS:** a super admin adds the Meseji account (API key and sender ID) under Providers › SMS, checks
its balance and sends a test there. The key is stored encrypted like the email password. Each test
is charged as one SMS. Staff add their phone number under Settings › Account and confirm it with a code.
The portal then sends an SMS when their password changes and, if they ask for it, their sign-in code;
an invitation can go by SMS too. Email always works without any of this. The wording is under
Providers › SMS templates. The portal sends one person at most 5 SMS of a kind in an hour and 10 in a
day, and everyone together 100 of a kind in a day.

**Emails the portal sends by itself:** to a school's admins and admissions officers when a parent
sends an enquiry or application (at most one every 15 minutes per school, without the parent's
details), and to super admins when the backup outside the server stops working.

**Two-step sign-in:** a super admin turns it on under Settings › Account, by saving 10 backup codes
and typing a code sent by email. When email is down, a backup code gets them in. With neither, turn
it off from the server (the password stays the same), sign in and turn it on again:

```sh
docker compose run --rm --build tools bun run admin:two-step-off -- --email you@example.com
```

The backup codes are encrypted with a key made from `BETTER_AUTH_SECRET`: if that changes, make new
ones, or use the command above.

**Adding a school:** a super admin adds it in the portal under Website › Schools, fills in its
website, previews it and publishes it; until then visitors can't see any of it. It works at
`juvikischools.ac.tz/<school>` with no change on the server. Its own address,
`<school>.juvikischools.ac.tz`, is optional and needs one DNS record and one Traefik router: the
steps are in the portal, in that school's panel, and in [deploy/vps/README.md](deploy/vps/README.md).

**Website visits:** the portal's home page shows a line chart of visits to each site. The website
counts them itself, without cookies or outside services, and stores only a number per site and day.
Super admins see every site, other staff their own school. Counting starts when this version is
installed.

School admins can invite and manage staff of their own school; only super admins can make super
admins.

To update after new code is merged: `git pull && docker compose --profile server up -d --build`.
New database migrations run automatically before the site starts.

**Backups:** dumps land in `./backups`, on the same server and without photos. Set up the encrypted
nightly copy outside the server with [deploy/offsite-backup/README.md](deploy/offsite-backup/README.md).
Restore a local dump with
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

## Work on your Mac with VS Code (no Docker needed)

On your Mac, PostgreSQL runs as a normal app and the site runs with Bun. Docker is only used on
the server.

One-time setup:

1. Install [VS Code](https://code.visualstudio.com/), [Postgres.app](https://postgresapp.com/)
   (open it and press Initialize; it then starts with your Mac) and Bun:
   `curl -fsSL https://bun.sh/install | bash`. Git comes with `xcode-select --install`.
   With Homebrew instead of Postgres.app: `brew install postgresql@17 && brew services start postgresql@17`.
2. Get the code and open it:
   ```sh
   git clone https://github.com/ipyana/juviki-school-finder.git
   cd juviki-school-finder
   code .
   ```
   VS Code offers the recommended extensions; accept them.
3. In VS Code's terminal (Terminal > New Terminal):
   ```sh
   cp .env.example .env     # then edit .env (see below)
   bun install
   bun run setup            # creates the local database and its tables
   bun run admin:create -- --email you@example.com --name "Your Name" --password 'test-password'
   ```
   In `.env`, replace `change-me` in `DATABASE_URL` with any password (setup creates the
   database user with it), and set `BETTER_AUTH_SECRET` to the output of `openssl rand -base64 32`.
   `POSTGRES_PASSWORD` is only used by Docker.

Every day, in two VS Code terminals: `bun run dev` (the website) and `bun run dev:portal`
(the staff portal). Then open:

- Website: http://localhost:8080 · Riverside: http://localhost:8080/riverside ·
  Juviki: http://localhost:8080/juviki
- Portal: http://localhost:8081 (sign in with the account from `admin:create`)
- Locally the schools open under /riverside and /juviki; the subdomains only work on the
  real domain.
- Forms, portal sign-in, photo uploads and fees all save to the local database, separate from
  the live site. Uploaded photos go in `data/uploads`, shared by the website and the portal.
- To start again with an empty database: `bun run db:reset`, then `admin:create` again.
- `bun run test` runs the tests; `bun run build` and `bun run build:portal` check the
  production builds.

If you prefer Docker for the database, use `bun run setup:docker` instead of `bun run setup`,
with `POSTGRES_PASSWORD` matching the password in `DATABASE_URL`. To try the exact production
setup (built apps in Docker): `docker compose up --build`.

After changing `packages/core/src/db/schema.ts`, run `bun run db:generate` and commit the new
file in `packages/core/migrations/`; `bun run db:migrate` applies it locally.
