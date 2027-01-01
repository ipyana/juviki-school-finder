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
- **Secrets.** In the server's `.env` (template: `.env.example`); never in the repo. Passwords of outside
  services typed in the portal go in the database through `encryptSecret`
  (`packages/core/src/secrets.server.ts`), never as plain text, in a log or back to the browser.

## Project rules

- Visitor-facing text is written inline as `tr({ en, sw })` from `useLang()` (`src/lib/i18n.tsx`); never a single-language string. Why: the whole site must switch between English and Swahili.
- All website wording, photos and lists (both school sites and the main JUVIKI page, including headings and button labels) are built-in defaults in `packages/core/src/site-content/school-defaults.ts` and `group-defaults.ts`, as `Text` pairs, icon keys and image refs (`builtin:<name>` or `/media/...`). Never hard-code visible wording in JSX; add it to the defaults and to its section's fields. Why: staff edit every part of the sites in the portal.
- Sections are listed in `packages/core/src/site-content/sections.ts` (`SITE_SECTIONS`). Each section owns top-level content keys and describes them with fields (`fields.ts`); the portal draws the form and the server builds the validator from that list, so a new editable part needs no new form code. School pages read content with `useSiteContent()` and the main page with `useGroupContent()` (`src/lib/site-content.ts`), and wrap each section in `on("<key>")`. Never rename a section key or a content key (they are stored in the database). Adding a field is safe: saved content that lacks it gets the built-in value. Why: no saved row must mean "shown with the built-in text".
- The main JUVIKI page (scope `group`, portal Website › JUVIKI Schools page) is edited by super admins only. Logos are uploaded per site in the Logo section; an empty logo shows the built-in crest.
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
- Drafts live in `content_drafts`, never in the live tables: one per item, holding the editing form's values. The website must not read that table. Every content save goes through `apps/portal/src/server/drafts.server.ts`, which checks the draft is still the one the person opened (`draft_revision`), writes the draft or the live row, and logs it, in one transaction. A section's on/off switch and deleting take effect at once. Why: unfinished work must never reach visitors, and colleagues must not overwrite each other unseen.
- Every change staff make (content, roles, invitations) adds a row to `activity_log` with `logActivity(tx, ...)` in the same transaction; rows are never edited or deleted. A new kind or action needs its name in `apps/portal/src/lib/activity-labels.ts`. Super admins read the whole log, school admins their own school's (`activitySchools`). Why: admins can trust that the list is complete.
- Previews: the portal opens the website page in a frame and hands the edited content over with `postMessage` (`packages/core/src/preview.ts`, `PreviewDialog` in the portal, `PreviewBridge` on the website, which accepts messages from the portal's address only). Never add a website address that serves drafts. The site must stay frameable by the portal. Why: a draft never leaves the signed-in person's browser.
- Each published wording of a section is kept in `section_versions`. Going back opens an old version in the editing form, to be published like any other edit, so it is checked and logged the same way. Files in `site_assets` are never deleted, because old versions use them.
- Shared-link previews (WhatsApp, Facebook) use the 1200x630 card at `/share/<school or group>.jpg`: `sharePreviewMeta` (`src/lib/share-preview.ts`) adds it in the `/$school` layout and on `/`, and `src/lib/share-card.server.ts` puts the uploaded logo over the crest. The cards in `src/assets/share/` are pictures with the name, town and address drawn in, so redraw them if those or the site colours change, keeping the 240px logo square at left 480, top 36 on white. Why: preview crawlers need full addresses and small, opaque JPEGs, which raw logo uploads are not.
- Email: mail servers are rows in `email_providers`, one active at a time, managed by super admins in the portal's Providers area; SMS and payments get their own tables and pages there. Every portal email is an entry in `packages/core/src/email-templates.ts` and is sent with `sendEmail` (or `sendEmailLater` when the person shouldn't wait) from `apps/portal/src/server/email.server.ts`. Never rename a template key. Links, codes and sign-in details are added by code, not by the wording. Why: staff edit the wording, and an edit must not be able to break an email.
- A sign-in from a browser not in `known_devices` emails the person. The city comes from a file in the portal's Docker image (`GEO_CITY_DB`), never an outside service, and emails that show it must credit DB-IP. A new way to sign in must go through `noteSignIn` too.
- Two-step sign-in (super admins, Settings › Account) is Better Auth's two-factor plugin plus the rules in `apps/portal/src/server/two-step.server.ts`: it only turns on after backup codes were shown and an emailed code was typed back, and never by itself. A new way to sign in must ask for the second step too. Its log rows are written just after the change, because the plugin makes the change itself. The way back in without email or codes is `packages/core/scripts/two-step-off.ts`. Why: a broken mail server must not lock the only super admin out.
