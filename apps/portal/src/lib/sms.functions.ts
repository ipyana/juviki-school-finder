/*
 * SMS providers and wording. The server checks the person is a super admin in server/sms.server.ts and
 * server/sms-messages.server.ts; these are the browser-facing calls.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { SMS_SERVICES } from "@juviki/core/sms";
import { SMS_KEYS, smsWordingProblem, tidySms } from "@juviki/core/sms-templates";

import { phoneInput } from "./phones.functions";

async function load() {
  const [sms, messages, { ProviderError }, session] = await Promise.all([
    import("@/server/sms.server"),
    import("@/server/sms-messages.server"),
    import("@/server/email.server"),
    import("@/server/session.server"),
  ]);
  return { ...sms, ...messages, ProviderError, actor: await session.requireUser() };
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
  const [providers, sentLately] = await Promise.all([
    s.listSmsProviders(s.actor),
    s.smsSentLately(s.actor),
  ]);
  return { providers, sentLately };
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
  .validator(idInput.extend({ to: phoneInput }))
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

/* ---------- Wording ---------- */

const keyInput = z.object({ key: z.enum(SMS_KEYS) });

export const listSmsTemplates = createServerFn({ method: "GET" }).handler(async () => {
  const s = await load();
  return s.listSmsTemplates(s.actor);
});

export const saveSmsTemplate = createServerFn({ method: "POST" })
  .validator(
    keyInput
      .extend({ content: z.string().max(500).transform(tidySms) })
      .refine((v) => smsWordingProblem(v.key, v.content) === null, "Unusable wording"),
  )
  .handler(async ({ data }) => {
    const s = await load();
    await s.saveSmsTemplate(s.actor, data.key, data.content);
    return { ok: true as const };
  });

export const resetSmsTemplate = createServerFn({ method: "POST" })
  .validator(keyInput)
  .handler(async ({ data }) => {
    const s = await load();
    await s.saveSmsTemplate(s.actor, data.key, null);
    return { ok: true as const };
  });
