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

- **Database.** Tables live in `packages/core/src/db/schema.ts` (Drizzle). After a change, run
  `bun run db:generate` and commit the new migration in `packages/core/migrations/`; never edit
  an applied migration.
- **Secrets.** Only in the server's `.env` (template: `.env.example`); never in the repo.

## Project rules

- Visitor-facing text is written inline as `tr({ en, sw })` from `useLang()` (`src/lib/i18n.tsx`); never a single-language string. Why: the whole site must switch between English and Swahili.
- Editable page content for each school site (hero slides, welcome message, stats, programmes, events, gallery, testimonials, contact details) lives in `src/content/school-site.ts` as `Text` pairs and icon keys, never hard-coded in JSX. Why: it is placeholder content that a CMS will replace, so it must stay plain data.
- Staff switch website sections on/off and edit some wording in the portal (Website › Pages and sections). Sections are listed in `packages/core/src/site-sections.ts`; school pages read them with `useSiteContent()` (`src/lib/site-content.ts`) and wrap each section in `on("<key>")`. A new section gets a key there first; never rename a key (it is stored in the database). Why: no saved row must mean "shown with the built-in text".
- School slugs are defined in `packages/core/src/schools.ts`; the website's full school details are in `src/lib/schools.ts`, and pages read the current one with `useSchool()`. Why: one place to add or edit a school.
- Every school page lives under `src/routes/$school.*`. Why: each school's site must be servable from its own subdomain later.
- Per-school colours come from the `[data-school]` token overrides in `src/styles.css`, not from classes in components. Why: both school sites share the same components.
- Form validation schemas live in `src/lib/form-schemas.ts` and mirror the database checks. Why: the server validates with them before saving, and the database rejects anything else.
- Host-based behaviour (which school a subdomain opens, in-site vs subdomain links) goes through `src/lib/site-host.ts`; never compare hostnames elsewhere. Why: previews have no subdomains, so the rule must live in one tested place.
- Two apps, one database: the public website is the top-level `src/`; the staff portal is `apps/portal/`; code both need (tables, migrations, roles, login settings, storage, school slugs) lives in `packages/core/` and is imported as `@juviki/core/...`. Why: the website never carries staff or student features, and each app deploys on its own.
- The website has no sign-in. Anything staff do (editing content, reading applications, later student records) is built in the portal. Why: keeps private data out of the public app.
- The browser never talks to the database. All reads and writes go through server functions (`*.functions.ts`), which import server-only code (`*.server.ts`, `@juviki/core/*.server`) only with `await import(...)` inside the handler. Why: files in `lib` and `routes` also ship to the browser.
- Portal pages live under `apps/portal/src/routes/_app/`; every portal server function checks the person's role for that school with `@juviki/core/permissions` before touching data. New portal pages are added to `PRODUCTS` in `apps/portal/src/components/shell/nav.ts` (the sidebar, menus and search all read it); pages use the shared table, side panel and form pieces in `apps/portal/src/components/data/`, and work on the school picked in the top bar (`useSchoolScope()`). Why: the gate only hides the page, the server decides who may read.
- Roles live in the `memberships` table (super_admin with no school; school_admin, editor, admissions_officer per school) and are granted by `packages/core/scripts/create-admin.ts` (first super admin) and otherwise only in the portal's Settings › Users and roles, through `apps/portal/src/server/users.server.ts`, which checks `canGrant` for every change. Invitations store only a hash of the emailed token. Why: nobody can sign up or give themselves a role.
- Public CMS content is read through `getPublicSchoolContent`, which returns published items only. The website's `src/routes/media/$.ts` serves published photos only; the portal's own media route serves hidden ones to staff of that school.
