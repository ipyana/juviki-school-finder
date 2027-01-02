/*
 * SMS providers. The server checks the person is a super admin in server/sms.server.ts; these are
 * the browser-facing calls.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { SMS_SERVICES, smsNumber } from "@juviki/core/sms";

async function load() {
  const [sms, { ProviderError }, session] = await Promise.all([
    import("@/server/sms.server"),
    import("@/server/email.server"),
    import("@/server/session.server"),
  ]);
  return { ...sms, ProviderError, actor: await session.requireUser() };
}

const idInput = z.object({ id: z.uuid() });

const providerInput = z.object({
  id: z.uuid().nullable(),
  name: z.string().trim().min(1).max(80),
  service: z.enum(SMS_SERVICES),
  // Networks allow up to 11 plain characters.
  senderId: z
    .string()
    .trim()
    .regex(/^[\x20-\x7e]{1,11}$/),
  // Sent as a request header, so nothing outside plain characters.
  apiKey: z
    .string()
    .trim()
    .max(500)
    .regex(/^[\x21-\x7e]*$/),
});

export const listSmsProviders = createServerFn({ method: "GET" }).handler(async () => {
  const s = await load();
  return s.listSmsProviders(s.actor);
});

/** Runs a change, returning a problem code instead of throwing when the page can explain it. */
async function changing(run: (s: Awaited<ReturnType<typeof load>>) => Promise<void>) {
  const s = await load();
  try {
    await run(s);
    return { problem: null };
  } catch (error) {
    if (error instanceof s.ProviderError) return { problem: error.code };
    throw error;
  }
}

export const saveSmsProvider = createServerFn({ method: "POST" })
  .validator(providerInput)
  .handler(({ data: { id, ...input } }) => changing((s) => s.saveSmsProvider(s.actor, id, input)));

export const activateSmsProvider = createServerFn({ method: "POST" })
  .validator(idInput)
  .handler(({ data }) => changing((s) => s.activateSmsProvider(s.actor, data.id)));

export const removeSmsProvider = createServerFn({ method: "POST" })
  .validator(idInput)
  .handler(({ data }) => changing((s) => s.removeSmsProvider(s.actor, data.id)));

export const testSmsProvider = createServerFn({ method: "POST" })
  .validator(
    idInput.extend({
      to: z
        .string()
        .max(30)
        .transform((typed, ctx) => {
          const number = smsNumber(typed);
          if (number) return number;
          ctx.addIssue({ code: "custom", message: "Not a Tanzanian mobile number" });
          return z.NEVER;
        }),
    }),
  )
  .handler(async ({ data }) => {
    const s = await load();
    return s.testSmsProvider(s.actor, data.id, data.to);
  });

export const checkSmsAccount = createServerFn({ method: "POST" })
  .validator(idInput)
  .handler(async ({ data }) => {
    const s = await load();
    return s.checkSmsAccount(s.actor, data.id);
  });

export const checkSmsDelivery = createServerFn({ method: "POST" })
  .validator(idInput.extend({ batchId: z.string().min(1).max(200) }))
  .handler(async ({ data }) => {
    const s = await load();
    return s.checkSmsDelivery(s.actor, data.id, data.batchId);
  });
