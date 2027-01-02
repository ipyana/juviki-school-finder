/*
 * Staff accounts, roles and invitations. Every change checks `canGrant` for the role and school
 * it touches, so school admins can only manage their own school and only super admins make
 * super admins.
 */
import { createHash, randomBytes } from "node:crypto";

import { getDb } from "@juviki/core/db.server";
import { mailConfigured } from "@juviki/core/mail.server";
import { canGrant, isSuperAdmin, removalProblem, userAdminSchools } from "@juviki/core/permissions";
import { invitations, memberships, users, type Role } from "@juviki/core/schema";
import { ROLE_NAMES } from "@juviki/core/roles";
import type { Text } from "@juviki/core/site-content/fields";
import { loadManagedSchool, loadManagedSchools } from "@juviki/core/sites.server";
import { and, asc, count, eq, gt, inArray, isNull } from "drizzle-orm";

import { logActivity } from "./activity.server";
import { portalUrl, sendEmail } from "./email.server";
import { tellAccountChanged } from "./phones.server";
import { AccessDenied, type CurrentUser } from "./session.server";
import { sendSms, smsConfigured, type SmsSent } from "./sms-messages.server";

const INVITE_DAYS = 7;

export class UserError extends Error {
  constructor(public code: string) {
    super(code);
    this.name = "UserError";
  }
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function deny(actor: CurrentUser, role: Role, school: string | null) {
  if (!canGrant(actor.memberships, role, school)) throw new AccessDenied();
}

/** Null for a role that isn't at one school. */
const schoolNameOf = async (slug: string | null) =>
  slug === null ? null : ((await loadManagedSchool(slug))?.name ?? slug);

/** How the activity log names a person. */
const personLabel = (p: { name: string; email: string }) => {
  const label = p.name && p.name !== p.email ? `${p.name} (${p.email})` : p.email;
  return { en: label, sw: label };
};

const ROLE_GIVEN = { en: "Role added", sw: "Jukumu limeongezwa" };
const ROLE_TAKEN = { en: "Role removed", sw: "Jukumu limeondolewa" };

async function tellRoleChanged(
  actor: CurrentUser,
  person: { name: string; email: string },
  change: Text,
  role: Role,
  school: string | null,
) {
  const place = await schoolNameOf(school);
  const named = (lang: "en" | "sw") => [ROLE_NAMES[role][lang], place].filter(Boolean).join(", ");
  tellAccountChanged(person, actor, change, { en: named("en"), sw: named("sw") });
}

/** Gives a role, logs it and tells the person, unless they have it already. */
async function grantRole(
  actor: CurrentUser,
  person: { id: string; name: string; email: string },
  role: Role,
  school: string | null,
) {
  const given = await getDb().transaction(async (tx) => {
    const added = await tx
      .insert(memberships)
      .values({ userId: person.id, role, school })
      .onConflictDoNothing()
      .returning({ id: memberships.id });
    if (added.length === 0) return false;
    await logActivity(tx, actor, {
      school,
      action: "role_added",
      kind: "user",
      key: person.id,
      label: personLabel(person),
      changes: [{ path: ["role"], before: null, after: role }],
    });
    return true;
  });
  if (given) await tellRoleChanged(actor, person, ROLE_GIVEN, role, school);
}

/** Staff the person may see, with their roles, and pending invitations. */
export async function listTeam(actor: CurrentUser) {
  const db = getDb();
  const superAdmin = isSuperAdmin(actor.memberships);
  const schools = userAdminSchools(
    actor.memberships,
    (await loadManagedSchools()).map((s) => s.slug),
  );
  if (schools.length === 0) throw new AccessDenied();

  // School admins see only roles at their schools (and the people holding them).
  const roleRows = await db
    .select({
      id: memberships.id,
      userId: memberships.userId,
      school: memberships.school,
      role: memberships.role,
    })
    .from(memberships)
    .where(superAdmin ? undefined : inArray(memberships.school, schools));
  const userIds = [...new Set(roleRows.map((r) => r.userId))];
  const people = superAdmin
    ? await db.select().from(users).orderBy(asc(users.name))
    : userIds.length
      ? await db.select().from(users).where(inArray(users.id, userIds)).orderBy(asc(users.name))
      : [];

  const pending = await db
    .select()
    .from(invitations)
    .where(
      and(
        isNull(invitations.acceptedAt),
        gt(invitations.expiresAt, new Date()),
        superAdmin ? undefined : inArray(invitations.school, schools),
      ),
    )
    .orderBy(asc(invitations.createdAt));

  return {
    mailConfigured: await mailConfigured(),
    smsConfigured: await smsConfigured(),
    users: people.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      created_at: u.createdAt.toISOString(),
      roles: roleRows
        .filter((r) => r.userId === u.id)
        .map((r) => ({ id: r.id, school: r.school, role: r.role })),
    })),
    invitations: pending.map((i) => ({
      id: i.id,
      email: i.email,
      name: i.name,
      school: i.school,
      role: i.role,
      expires_at: i.expiresAt.toISOString(),
    })),
  };
}

/**
 * Gives someone a role. An existing account just gets the role; anyone else gets an invitation
 * by email, and by SMS too when a phone number is given. The link is returned so it can be shared
 * by hand when neither goes out.
 */
export async function invite(
  actor: CurrentUser,
  input: {
    email: string;
    name: string;
    role: Role;
    school: string | null;
    /** As smsNumber() gives it; null for email only. */
    phone: string | null;
  },
) {
  deny(actor, input.role, input.school);
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const [existing] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) {
    await grantRole(actor, existing, input.role, input.school);
    return { result: "added" as const, link: null, emailed: false, sms: null };
  }

  // 128 random bits. Longer, and the link wouldn't fit in one SMS.
  const token = randomBytes(16).toString("base64url");
  await db.transaction(async (tx) => {
    // A new invitation replaces older pending ones for the same address and role.
    await tx
      .delete(invitations)
      .where(
        and(
          eq(invitations.email, email),
          eq(invitations.role, input.role),
          input.school === null ? isNull(invitations.school) : eq(invitations.school, input.school),
          isNull(invitations.acceptedAt),
        ),
      );
    await tx.insert(invitations).values({
      email,
      name: input.name.trim(),
      role: input.role,
      school: input.school,
      tokenHash: hashToken(token),
      invitedBy: actor.id,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    });
    await logActivity(tx, actor, {
      school: input.school,
      action: "invited",
      kind: "user",
      key: email,
      label: personLabel({ name: input.name.trim(), email }),
      changes: [{ path: ["role"], before: null, after: input.role }],
    });
  });
  const link = `${portalUrl()}/invite/${token}`;
  const roleName = ROLE_NAMES[input.role];
  const sent = await sendEmail("invitation", email, {
    words: {
      name: input.name.trim(),
      inviter: actor.name || actor.email,
      role: { en: roleName.en.toLowerCase(), sw: roleName.sw.toLowerCase() },
      place: (await schoolNameOf(input.school)) ?? "JUVIKI Schools",
      days: String(INVITE_DAYS),
    },
    link,
  });
  const sms: SmsSent | null = input.phone
    ? await sendSms(
        "staff_invitation",
        { phone: input.phone, userId: null },
        { link, days: String(INVITE_DAYS) },
      )
    : null;
  return { result: "invited" as const, link, emailed: sent.ok, sms };
}

export async function revokeInvitation(actor: CurrentUser, id: string) {
  const db = getDb();
  const [inv] = await db.select().from(invitations).where(eq(invitations.id, id)).limit(1);
  if (!inv) return;
  deny(actor, inv.role, inv.school);
  await db.transaction(async (tx) => {
    const removed = await tx
      .delete(invitations)
      .where(eq(invitations.id, id))
      .returning({ id: invitations.id });
    if (removed.length === 0) return;
    await logActivity(tx, actor, {
      school: inv.school,
      action: "invite_cancelled",
      kind: "user",
      key: inv.email,
      label: personLabel(inv),
      changes: [{ path: ["role"], before: inv.role, after: null }],
    });
  });
}

export async function addRole(
  actor: CurrentUser,
  input: { userId: string; role: Role; school: string | null },
) {
  deny(actor, input.role, input.school);
  const db = getDb();
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);
  if (!user) throw new UserError("not-found");
  await grantRole(actor, user, input.role, input.school);
}

export async function removeRole(actor: CurrentUser, membershipId: string) {
  const db = getDb();
  const [m] = await db.select().from(memberships).where(eq(memberships.id, membershipId)).limit(1);
  if (!m) return;
  deny(actor, m.role, m.school);
  const [row] = await db
    .select({ n: count() })
    .from(memberships)
    .where(eq(memberships.role, "super_admin"));
  const problem = removalProblem(actor.id, m, row?.n ?? 0);
  if (problem) throw new UserError(problem);
  const [person] = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, m.userId))
    .limit(1);
  const taken = await db.transaction(async (tx) => {
    const removed = await tx
      .delete(memberships)
      .where(eq(memberships.id, membershipId))
      .returning({ id: memberships.id });
    if (removed.length === 0) return false;
    await logActivity(tx, actor, {
      school: m.school,
      action: "role_removed",
      kind: "user",
      key: m.userId,
      label: personLabel(person ?? { name: "", email: m.userId }),
      changes: [{ path: ["role"], before: m.role, after: null }],
    });
    return true;
  });
  if (taken && person) await tellRoleChanged(actor, person, ROLE_TAKEN, m.role, m.school);
}

async function findOpenInvitation(token: string) {
  const [inv] = await getDb()
    .select()
    .from(invitations)
    .where(
      and(
        eq(invitations.tokenHash, hashToken(token)),
        isNull(invitations.acceptedAt),
        gt(invitations.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return inv ?? null;
}

/** What the invitation page shows (the school by its name), or null for a used, expired or unknown link. */
export async function describeInvitation(token: string) {
  const inv = await findOpenInvitation(token);
  if (!inv) return null;
  const [existing] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, inv.email))
    .limit(1);
  return {
    email: inv.email,
    name: inv.name,
    role: inv.role,
    school: await schoolNameOf(inv.school),
    hasAccount: Boolean(existing),
  };
}

/**
 * Accepts an invitation: makes the login (unless the address already has one) and gives the
 * role. The token can be used once.
 */
export async function acceptInvitation(
  token: string,
  input: { name: string; password: string },
  createCredentialUser: (u: { email: string; name: string; password: string }) => Promise<string>,
) {
  const db = getDb();
  const inv = await findOpenInvitation(token);
  if (!inv) throw new UserError("invalid-invitation");
  // Claim the invitation first so the same link can't be used twice at once.
  const claimed = await db
    .update(invitations)
    .set({ acceptedAt: new Date() })
    .where(and(eq(invitations.id, inv.id), isNull(invitations.acceptedAt)))
    .returning({ id: invitations.id });
  if (claimed.length === 0) throw new UserError("invalid-invitation");

  try {
    const [existing] = await db
      .select({ id: users.id, name: users.name })
      .from(users)
      .where(eq(users.email, inv.email))
      .limit(1);
    const userId =
      existing?.id ??
      (await createCredentialUser({
        email: inv.email,
        name: input.name.trim() || inv.name || inv.email,
        password: input.password,
      }));
    const person = {
      id: userId,
      name: existing?.name ?? (input.name.trim() || inv.name),
      email: inv.email,
    };
    await db.transaction(async (tx) => {
      await tx
        .insert(memberships)
        .values({ userId, role: inv.role, school: inv.school })
        .onConflictDoNothing();
      await logActivity(tx, person, {
        school: inv.school,
        action: "invite_accepted",
        kind: "user",
        key: userId,
        label: personLabel(person),
        changes: [{ path: ["role"], before: null, after: inv.role }],
      });
    });
    return { email: inv.email, hadAccount: Boolean(existing) };
  } catch (error) {
    // Something failed before the role was given: release the link so it can be tried again.
    await db.update(invitations).set({ acceptedAt: null }).where(eq(invitations.id, inv.id));
    throw error;
  }
}
