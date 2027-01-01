/* Schools: only super admins add, change, publish or delete them. */
import type { JsonValue } from "@juviki/core/site-content/fields";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { schoolSlugSchema } from "./site-slugs";

/**
 * Runs a change for a super admin, and returns a problem code instead of throwing when the page can
 * explain it.
 */
async function asSuperAdmin(
  run: (
    schools: typeof import("@/server/schools.server"),
    actor: import("@/server/session.server").CurrentUser,
  ) => Promise<void>,
) {
  const [{ requireUser, AccessDenied }, { isSuperAdmin }, schools, { SaveProblem }] =
    await Promise.all([
      import("@/server/session.server"),
      import("@juviki/core/permissions"),
      import("@/server/schools.server"),
      import("@/server/items.server"),
    ]);
  const actor = await requireUser();
  if (!isSuperAdmin(actor.memberships)) throw new AccessDenied();
  try {
    await run(schools, actor);
    return { problem: null };
  } catch (error) {
    if (error instanceof SaveProblem) return { problem: error.code };
    throw error;
  }
}

const form = z
  .record(z.string(), z.json())
  .refine((f) => JSON.stringify(f).length <= 20_000, "The form is too long");
type Form = { [key: string]: JsonValue };

const slugInput = z.object({ slug: schoolSlugSchema });

/** Adds a school; visitors don't see it until it is published. */
export const addSchool = createServerFn({ method: "POST" })
  .validator(z.object({ form }))
  .handler(({ data }) =>
    asSuperAdmin(async (s, actor) => {
      const { parseNewSchool } = await import("@juviki/core/site-content/school-form");
      const school = parseNewSchool(data.form as Form);
      if (!school) throw new Error("The form isn't complete");
      await s.addSchool(actor, school.slug, school.details);
    }),
  );

export const changeSchool = createServerFn({ method: "POST" })
  .validator(slugInput.extend({ form }))
  .handler(({ data }) =>
    asSuperAdmin(async (s, actor) => {
      const { parseSchoolDetails } = await import("@juviki/core/site-content/school-form");
      const details = parseSchoolDetails(data.form as Form);
      if (!details) throw new Error("The form isn't complete");
      await s.changeSchool(actor, data.slug, details);
    }),
  );

export const setSchoolPublished = createServerFn({ method: "POST" })
  .validator(slugInput.extend({ publish: z.boolean() }))
  .handler(({ data }) =>
    asSuperAdmin((s, actor) => s.setSchoolPublished(actor, data.slug, data.publish)),
  );

/** Uses the school's own web address, after checking that it opens the website, or stops. */
export const setOwnAddress = createServerFn({ method: "POST" })
  .validator(slugInput.extend({ own: z.boolean() }))
  .handler(({ data }) => asSuperAdmin((s, actor) => s.setOwnAddress(actor, data.slug, data.own)));

export const deleteSchool = createServerFn({ method: "POST" })
  .validator(slugInput)
  .handler(({ data }) => asSuperAdmin((s, actor) => s.deleteSchool(actor, data.slug)));
