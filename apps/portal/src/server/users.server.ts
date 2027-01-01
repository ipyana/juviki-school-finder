/*
 * Staff accounts, roles and invitations. Every change checks `canGrant` for the role and school
 * it touches, so school admins can only manage their own school and only super admins make
 * super admins.
 */
import { createHash, randomBytes } from "node:crypto";

import { getDb } from "@juviki/core/db.server";
import { mailConfigured, sendMail } from "@juviki/core/mail.server";
import { canGrant, isSuperAdmin, removalProblem, userAdminSchools } from "@juviki/core/permissions";
import { invitations, memberships, users, type Role } from "@juviki/core/schema";
import { SCHOOL_NAMES, SCHOOL_SLUGS, isSchoolSlug } from "@juviki/core/schools";
import { and, asc, count, eq, gt, inArray, isNull } from "drizzle-orm";

import { logActivity } from "./activity.server";
import { AccessDenied, type CurrentUser } from "./session.server";

const INVITE_DAYS = 7;
const ALL = [...SCHOOL_SLUGS];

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

/** How the activity log names a person. */
const personLabel = (p: { name: string; email: string }) => {
  const label = p.name && p.name !== p.email ? `${p.name} (${p.email})` : p.email;
  return { en: label, sw: label };
};

/** Gives a role and logs it, unless the person has it already. */
async function grantRole(
  actor: CurrentUser,
  person: { id: string; name: string; email: string },
  role: Role,
  school: string | null,
) {
  await getDb().transaction(async (tx) => {
    const added = await tx
      .insert(memberships)
      .values({ userId: person.id, role, school })
      .onConflictDoNothing()
      .returning({ id: memberships.id });
    if (added.length === 0) return;
    await logActivity(tx, actor, {
      school,
      action: "role_added",
      kind: "user",
      key: person.id,
      label: personLabel(person),
      changes: [{ path: ["role"], before: null, after: role }],
    });
  });
}

/** Staff the person may see, with their roles, and pending invitations. */
export async function listTeam(actor: CurrentUser) {
  const db = getDb();
  const superAdmin = isSuperAdmin(actor.memberships);
  const schools = userAdminSchools(actor.memberships, ALL);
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
    mailConfigured: mailConfigured(),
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

function inviteEmail(input: {
  name: string;
  role: Role;
  school: string | null;
  link: string;
  by: string;
}) {
  const place =
    input.school && isSchoolSlug(input.school) ? SCHOOL_NAMES[input.school] : "JUVIKI Schools";
  const roleName: Record<Role, string> = {
    super_admin: "super admin",
    school_admin: "school admin",
    editor: "website editor",
    admissions_officer: "admissions officer",
  };
  const greeting = input.name ? `Hello ${input.name},` : "Hello,";
  const text = `${greeting}

${input.by} has invited you to the JUVIKI Schools staff portal as ${roleName[input.role]} for ${place}.

Open this link to choose your password (it works for ${INVITE_DAYS} days):
${input.link}

If you weren't expecting this, you can ignore this email.`;
  const esc = (s: string) =>
    s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<p>${esc(greeting)}</p><p>${esc(input.by)} has invited you to the JUVIKI Schools staff portal as <b>${roleName[input.role]}</b> for ${esc(place)}.</p><p><a href="${esc(input.link)}">Choose your password</a> (the link works for ${INVITE_DAYS} days).</p><p style="color:#666">If you weren't expecting this, you can ignore this email.</p>`;
  return { subject: "Your invitation to the JUVIKI Schools portal", text, html };
}

/**
 * Gives someone a role. An existing account just gets the role; anyone else gets an invitation
 * by email, and the link is returned so it can be shared by hand when email isn't set up.
 */
export async function invite(
  actor: CurrentUser,
  input: { email: string; name: string; role: Role; school: string | null },
  portalUrl: string,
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
    return { result: "added" as const, link: null, emailed: false };
  }

  const token = randomBytes(32).toString("base64url");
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
  const link = `${portalUrl.replace(/\/$/, "")}/invite/${token}`;
  const emailed = await sendMail({
    to: email,
    ...inviteEmail({
      name: input.name.trim(),
      role: input.role,
      school: input.school,
      link,
      by: actor.name || actor.email,
    }),
  });
  return { result: "invited" as const, link, emailed };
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
  await db.transaction(async (tx) => {
    const removed = await tx
      .delete(memberships)
      .where(eq(memberships.id, membershipId))
      .returning({ id: memberships.id });
    if (removed.length === 0) return;
    await logActivity(tx, actor, {
      school: m.school,
      action: "role_removed",
      kind: "user",
      key: m.userId,
      label: personLabel(person ?? { name: "", email: m.userId }),
      changes: [{ path: ["role"], before: m.role, after: null }],
    });
  });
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

/** What the invitation page shows, or null for a used, expired or unknown link. */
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
    school: inv.school,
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
