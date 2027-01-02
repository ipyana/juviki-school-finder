/*
 * Emails that no click in the portal causes: a parent wrote through a website, or the backup
 * doesn't work. The website can't send email itself (it has no access to the mail password, on
 * purpose), so the portal looks in the database every minute. Started by `notices.plugin.ts`.
 * Imports are relative: this is built apart from the pages.
 */
import { getDb } from "@juviki/core/db.server";
import {
  backupDetails,
  fromParents,
  type EmailKey,
  type EmailValues,
} from "@juviki/core/email-templates";
import { mailConfigured, portalUrl, sendEmail } from "@juviki/core/mail.server";
import { applications, backupStatus, enquiries, memberships, users } from "@juviki/core/schema";
import { loadManagedSchool } from "@juviki/core/sites.server";
import { and, eq, gt, inArray, isNull, max, sql } from "drizzle-orm";

import { formatDateTime } from "../lib/format";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** A burst of forms, or someone abusing one, becomes one email per school in this time. */
const SCHOOL_PAUSE = 15 * MINUTE;
/** Older ones have been seen by now, e.g. when email was only just set up. */
const TOO_OLD = 3 * 24 * HOUR;
/** A day, plus room for a slow run and a retry. */
const BACKUP_OVERDUE = 27 * HOUR;
/** After email failed, before trying again. */
const MAIL_PAUSE = 15 * MINUTE;

type Person = { name: string; email: string };

async function superAdmins(): Promise<Person[]> {
  return getDb()
    .selectDistinct({ name: users.name, email: users.email })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(eq(memberships.role, "super_admin"));
}

/** Who answers this school's parents. */
async function admissionsStaff(school: string): Promise<Person[]> {
  const staff = await getDb()
    .selectDistinct({ name: users.name, email: users.email })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(
      and(
        eq(memberships.school, school),
        inArray(memberships.role, ["school_admin", "admissions_officer"]),
      ),
    );
  return staff.length ? staff : superAdmins();
}

let mailPausedUntil = 0;

/** Emails everyone, and says whether anyone got it. */
async function tell(people: Person[], key: EmailKey, values: EmailValues): Promise<boolean> {
  let any = false;
  for (const { name, email } of people) {
    const r = await sendEmail(key, email, { ...values, words: { ...values.words, name } });
    any ||= r.ok;
  }
  if (!any) mailPausedUntil = Date.now() + MAIL_PAUSE;
  return any;
}

const waiting = (t: typeof enquiries | typeof applications) =>
  and(isNull(t.staffNotifiedAt), gt(t.createdAt, new Date(Date.now() - TOO_OLD)));

export async function tellSchools() {
  const db = getDb();
  const schools = new Set<string>();
  for (const t of [applications, enquiries])
    for (const r of await db.selectDistinct({ school: t.school }).from(t).where(waiting(t)))
      schools.add(r.school);

  for (const school of schools) {
    if (Date.now() < mailPausedUntil) return;
    await db.transaction(async (tx) => {
      // Two portals at once, as during an update, must not both send it.
      const [lock] = await tx.execute<{ ok: boolean }>(
        sql`select pg_try_advisory_xact_lock(hashtext('notices'), hashtext(${school})) as ok`,
      );
      if (!lock?.ok) return;
      let last = 0;
      for (const t of [applications, enquiries]) {
        const [row] = await tx
          .select({ at: max(t.staffNotifiedAt) })
          .from(t)
          .where(eq(t.school, school));
        last = Math.max(last, row?.at?.getTime() ?? 0);
      }
      if (Date.now() - last < SCHOOL_PAUSE) return;

      const ids = async (t: typeof enquiries | typeof applications) =>
        (
          await tx
            .select({ id: t.id })
            .from(t)
            .where(and(eq(t.school, school), waiting(t)))
        ).map((r) => r.id);
      const applied = await ids(applications);
      const asked = await ids(enquiries);
      if (applied.length + asked.length === 0) return;
      const name = (await loadManagedSchool(school))?.name ?? school;
      // Counts only: parents' and children's details stay in the portal.
      const told = await tell(await admissionsStaff(school), "new_from_parent", {
        words: { school: name, what: fromParents(applied.length, asked.length) },
        link: `${portalUrl()}/admissions/${applied.length ? "applications" : "enquiries"}`,
      });
      if (!told) return;
      const staffNotifiedAt = new Date();
      if (applied.length)
        await tx
          .update(applications)
          .set({ staffNotifiedAt })
          .where(inArray(applications.id, applied));
      if (asked.length)
        await tx.update(enquiries).set({ staffNotifiedAt }).where(inArray(enquiries.id, asked));
    });
  }
}

/** Two failures in a row (they are an hour apart), or silence. */
export function backupProblem(
  s: { lastSuccessAt: Date | null; lastFailedAt: Date | null; failingSince: Date | null },
  now: number,
): boolean {
  if (s.failingSince && s.lastFailedAt && s.lastFailedAt > s.failingSince) return true;
  return s.lastSuccessAt !== null && now - s.lastSuccessAt.getTime() > BACKUP_OVERDUE;
}

export async function tellAboutBackup() {
  const db = getDb();
  await db.transaction(async (tx) => {
    const [status] = await tx
      .select()
      .from(backupStatus)
      .where(and(eq(backupStatus.name, "offsite"), isNull(backupStatus.alertedAt)))
      .for("update", { skipLocked: true });
    if (!status || !backupProblem(status, Date.now())) return;
    const time = (d: Date | null) => d && formatDateTime(d.toISOString());
    const told = await tell(await superAdmins(), "backup_failed", {
      words: {},
      details: backupDetails({
        last: time(status.lastSuccessAt),
        since: time(status.failingSince),
      }),
    });
    if (told)
      await tx
        .update(backupStatus)
        .set({ alertedAt: new Date() })
        .where(eq(backupStatus.name, "offsite"));
  });
}

let busy = false;

async function look(started: number) {
  if (busy || Date.now() < mailPausedUntil) return;
  busy = true;
  try {
    if (await mailConfigured()) {
      await tellSchools();
      // After the whole server was off, the backup gets time to catch up first.
      if (Date.now() - started > 30 * MINUTE) await tellAboutBackup();
    }
  } catch (error) {
    console.error("Notices could not be sent", error);
  }
  busy = false;
}

export function startNotices() {
  const started = Date.now();
  setInterval(() => void look(started), MINUTE).unref();
}
