/*
 * Users, roles and invitations. The rules (who may grant what) live in
 * server/users.server.ts and @juviki/core/permissions; these are the browser-facing calls.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { ROLES } from "@juviki/core/roles";

import { phoneInput } from "./phones.functions";
import { schoolSlugSchema } from "./site-slugs";

const roleInput = z
  .object({ role: z.enum(ROLES), school: schoolSlugSchema.nullable() })
  .refine((v) => (v.role === "super_admin") === (v.school === null), "School doesn't match role");

async function load() {
  const [users, session] = await Promise.all([
    import("@/server/users.server"),
    import("@/server/session.server"),
  ]);
  return { ...users, actor: await session.requireUser() };
}

export const listTeam = createServerFn({ method: "GET" }).handler(async () => {
  const s = await load();
  return s.listTeam(s.actor);
});

export const inviteStaff = createServerFn({ method: "POST" })
  .validator(
    z.intersection(
      z.object({
        email: z.email().max(200),
        name: z.string().trim().max(120),
        phone: phoneInput.nullable(),
      }),
      roleInput,
    ),
  )
  .handler(async ({ data }) => {
    const s = await load();
    return s.invite(s.actor, data);
  });

export const revokeInvitation = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => {
    const s = await load();
    await s.revokeInvitation(s.actor, data.id);
    return { ok: true as const };
  });

export const addRole = createServerFn({ method: "POST" })
  .validator(z.intersection(z.object({ userId: z.string().min(1).max(100) }), roleInput))
  .handler(async ({ data }) => {
    const s = await load();
    await s.addRole(s.actor, data);
    return { ok: true as const };
  });

/** Returns a problem code instead of throwing, so the page can explain it. */
export const removeRole = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.uuid() }))
  .handler(async ({ data }) => {
    const s = await load();
    try {
      await s.removeRole(s.actor, data.id);
      return { ok: true as const, problem: null };
    } catch (error) {
      if (error instanceof s.UserError) return { ok: false as const, problem: error.code };
      throw error;
    }
  });

/* ---------- Accepting an invitation (no sign-in needed: the link is the proof) ---------- */

const tokenInput = z.object({ token: z.string().min(20).max(100) });

export const getInvitation = createServerFn({ method: "GET" })
  .validator(tokenInput)
  .handler(async ({ data }) => {
    const { describeInvitation } = await import("@/server/users.server");
    return describeInvitation(data.token);
  });

export const acceptInvitation = createServerFn({ method: "POST" })
  .validator(
    tokenInput.extend({ name: z.string().trim().max(120), password: z.string().min(8).max(200) }),
  )
  .handler(async ({ data }) => {
    const [{ acceptInvitation: accept, UserError }, { createCredentialUser }] = await Promise.all([
      import("@/server/users.server"),
      import("@/server/auth.server"),
    ]);
    try {
      const r = await accept(data.token, data, createCredentialUser);
      return { ok: true as const, ...r };
    } catch (error) {
      if (error instanceof UserError) return { ok: false as const, email: null, hadAccount: false };
      throw error;
    }
  });
