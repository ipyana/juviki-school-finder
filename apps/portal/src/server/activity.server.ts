/* Writing and reading the activity log: who changed what, and when. */
import type { ActivityAction, ActivityKind, Change } from "@juviki/core/activity";
import { getDb } from "@juviki/core/db.server";
import { activitySchools, isSuperAdmin } from "@juviki/core/permissions";
import { activityLog } from "@juviki/core/schema";
import { loadManagedSchools } from "@juviki/core/sites.server";
import type { Text } from "@juviki/core/site-content/fields";
import { and, desc, eq, inArray, isNull, lt } from "drizzle-orm";

import { AccessDenied, type CurrentUser } from "./session.server";

export type Tx = Parameters<Parameters<ReturnType<typeof getDb>["transaction"]>[0]>[0];
export type Actor = Pick<CurrentUser, "id" | "name" | "email">;

/** Adds one line to the log. Call it in the same transaction as the change it describes. */
export async function logActivity(
  tx: Tx,
  actor: Actor,
  entry: {
    /** A school slug, "group" for the main site, or null for super admin roles. */
    school: string | null;
    action: ActivityAction;
    kind: ActivityKind;
    key: string;
    label: Text;
    changes?: Change[];
  },
) {
  await tx.insert(activityLog).values({
    ...entry,
    actorId: actor.id,
    actorName: actor.name || actor.email,
    actorEmail: actor.email,
  });
}

const PAGE_SIZE = 50;

/** The newest entries this person may see; `before` is the last id of the previous page. */
export async function listActivity(
  actor: CurrentUser,
  filter: { place: string | null; kind: ActivityKind | null; before: number | null },
) {
  const allowed = activitySchools(
    actor.memberships,
    (await loadManagedSchools()).map((s) => s.slug),
  );
  if (allowed !== "all" && allowed.length === 0) throw new AccessDenied();
  const t = activityLog;
  const rows = await getDb()
    .select()
    .from(t)
    .where(
      and(
        allowed === "all" ? undefined : inArray(t.school, allowed),
        filter.place === null
          ? undefined
          : filter.place === "all-schools"
            ? isNull(t.school)
            : eq(t.school, filter.place),
        filter.kind ? eq(t.kind, filter.kind) : undefined,
        filter.before ? lt(t.id, filter.before) : undefined,
      ),
    )
    .orderBy(desc(t.id))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  // School admins can't look up super admins' emails elsewhere, so they don't get them here.
  const showEmail = isSuperAdmin(actor.memberships);
  return {
    entries: page.map((r) => ({
      id: r.id,
      school: r.school,
      action: r.action,
      kind: r.kind,
      key: r.key,
      label: r.label,
      changes: r.changes,
      actor_name: r.actorName,
      actor_email: showEmail ? r.actorEmail : null,
      created_at: r.createdAt.toISOString(),
    })),
    next: rows.length > PAGE_SIZE ? page.at(-1)!.id : null,
  };
}
