/* A staff member's own phone number. The rules are in server/phones.server.ts. */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { smsNumber } from "@juviki/core/sms";

async function load() {
  const [phones, session] = await Promise.all([
    import("@/server/phones.server"),
    import("@/server/session.server"),
  ]);
  return { ...phones, actor: await session.requireUser() };
}

/** A typed number, turned into the form SMS companies want. */
export const phoneInput = z
  .string()
  .max(30)
  .transform((typed, ctx) => {
    const number = smsNumber(typed);
    if (number) return number;
    ctx.addIssue({ code: "custom", message: "Not a Tanzanian mobile number" });
    return z.NEVER;
  });
const password = z.string().min(1).max(200);

/** Each returns a problem code the page can explain, or null. */
export const startPhone = createServerFn({ method: "POST" })
  .validator(z.object({ phone: phoneInput, password }))
  .handler(async ({ data }) => {
    const s = await load();
    return { problem: await s.startPhone(s.actor, data) };
  });

export const confirmPhone = createServerFn({ method: "POST" })
  .validator(z.object({ code: z.string().regex(/^\d{6}$/) }))
  .handler(async ({ data }) => {
    const s = await load();
    return { problem: await s.confirmPhone(s.actor, data.code) };
  });

export const removePhone = createServerFn({ method: "POST" })
  .validator(z.object({ password }))
  .handler(async ({ data }) => {
    const s = await load();
    return { problem: await s.removePhone(s.actor, data.password) };
  });
