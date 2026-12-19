<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Visitor-facing text is written inline as `tr({ en, sw })` from `useLang()` (`src/lib/i18n.tsx`); never a single-language string. Why: the whole site must switch between English and Swahili.
- Editable page content for each school site (hero slides, welcome message, stats, programmes, events, gallery, testimonials, contact details) lives in `src/content/school-site.ts` as `Text` pairs and icon keys, never hard-coded in JSX. Why: it is placeholder content that a CMS will replace, so it must stay plain data.
- Schools are defined only in `src/lib/schools.ts`; pages read the current one with `useSchool()`. Why: one place to add or edit a school.
- Every school page lives under `src/routes/$school.*`. Why: each school's site must be servable from its own subdomain later.
- Per-school colours come from the `[data-school]` token overrides in `src/styles.css`, not from classes in components. Why: both school sites share the same components.
- Form validation schemas live in `src/lib/form-schemas.ts` and mirror the database checks. Why: visitors insert rows directly and the database rejects anything else.
- Host-based behaviour (which school a subdomain opens, in-site vs subdomain links) goes through `src/lib/site-host.ts`; never compare hostnames elsewhere. Why: previews have no subdomains, so the rule must live in one tested place.
- Staff-only pages live under `src/routes/_authenticated/` and read data with the browser client; access is enforced by row-level security through `has_role(auth.uid(), 'admin')`. Why: the gate only hides the page, the database decides who may read.
- The staff mailbox that receives the admin role is set in the `grant_staff_role` database function, never in app code. Why: the role must not be grantable from the browser.
- Public CMS content is read through `getPublicSchoolContent` with the publishable-key server client; staff editing uses the browser client. Why: server-rendered public pages need public data without exposing privileged credentials.
