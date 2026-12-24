<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## Self-hosted backend

The site no longer uses Lovable Cloud. It runs on the owner's own server with PostgreSQL
(see README). If Lovable offers to enable Cloud, Supabase or its AI gateway, decline: the
database, logins and file storage are managed in this repository.

- **Database.** Tables live in `src/server/db/schema.ts` (Drizzle). After a change, run
  `bun run db:generate` and commit the new migration in `db/migrations/`; never edit an
  applied migration.
- **Secrets.** Only in the server's `.env` (template: `.env.example`); never in the repo.

## Project rules

- Visitor-facing text is written inline as `tr({ en, sw })` from `useLang()` (`src/lib/i18n.tsx`); never a single-language string. Why: the whole site must switch between English and Swahili.
- Editable page content for each school site (hero slides, welcome message, stats, programmes, events, gallery, testimonials, contact details) lives in `src/content/school-site.ts` as `Text` pairs and icon keys, never hard-coded in JSX. Why: it is placeholder content that a CMS will replace, so it must stay plain data.
- Schools are defined only in `src/lib/schools.ts`; pages read the current one with `useSchool()`. Why: one place to add or edit a school.
- Every school page lives under `src/routes/$school.*`. Why: each school's site must be servable from its own subdomain later.
- Per-school colours come from the `[data-school]` token overrides in `src/styles.css`, not from classes in components. Why: both school sites share the same components.
- Form validation schemas live in `src/lib/form-schemas.ts` and mirror the database checks. Why: the server validates with them before saving, and the database rejects anything else.
- Host-based behaviour (which school a subdomain opens, in-site vs subdomain links) goes through `src/lib/site-host.ts`; never compare hostnames elsewhere. Why: previews have no subdomains, so the rule must live in one tested place.
- The browser never talks to the database. All reads and writes go through server functions (`src/lib/*.functions.ts`), which import server code (`src/server/*.server.ts`) only with `await import(...)` inside the handler. Why: files in `src/lib` and `src/routes` also ship to the browser.
- Staff-only pages live under `src/routes/_authenticated/`; every staff server function checks the person's role for that school with `src/server/permissions.ts` before touching data. Why: the gate only hides the page, the server decides who may read.
- Roles live in the `memberships` table (super_admin with no school; school_admin, editor, admissions_officer per school) and are granted only by `scripts/create-admin.ts` or, later, by super admins in the admin panel. Why: nobody can sign up or give themselves a role.
- Public CMS content is read through `getPublicSchoolContent`, which returns published items only. Uploaded photos are served by `src/routes/media/$.ts`, which serves hidden photos only to staff of that school.
