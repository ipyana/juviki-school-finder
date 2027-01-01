/*
 * Email providers, email wording and "forgot password". The server checks the person is a super
 * admin in server/email.server.ts; these are the browser-facing calls.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { EMAIL_KEYS, emailContentSchema } from "@juviki/core/email-templates";

async function load() {
  const [email, session] = await Promise.all([
    import("@/server/email.server"),
    import("@/server/session.server"),
  ]);
  return { ...email, actor: await session.requireUser() };
}

const idInput = z.object({ id: z.uuid() });
// No line breaks or angle brackets: these end up in email headers.
const line = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^\r\n<>]+$/);

const providerInput = z.object({
  id: z.uuid().nullable(),
  name: line(80),
  host: z
    .string()
    .trim()
    .toLowerCase()
    .max(253)
    .regex(/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/),
  port: z.number().int().min(1).max(65535),
  security: z.enum(["starttls", "tls"]),
  username: line(200),
  password: z.string().max(500),
  fromName: line(80),
  fromAddress: z.email().max(200),
});

export const listProviders = createServerFn({ method: "GET" }).handler(async () => {
  const s = await load();
  return s.listProviders(s.actor);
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

export const saveProvider = createServerFn({ method: "POST" })
  .validator(providerInput)
  .handler(({ data: { id, ...input } }) => changing((s) => s.saveProvider(s.actor, id, input)));

export const activateProvider = createServerFn({ method: "POST" })
  .validator(idInput)
  .handler(({ data }) => changing((s) => s.activateProvider(s.actor, data.id)));

export const removeProvider = createServerFn({ method: "POST" })
  .validator(idInput)
  .handler(({ data }) => changing((s) => s.removeProvider(s.actor, data.id)));

export const testProvider = createServerFn({ method: "POST" })
  .validator(idInput.extend({ to: z.email().max(200) }))
  .handler(async ({ data }) => {
    const s = await load();
    return s.testProvider(s.actor, data.id, data.to);
  });

/* ---------- Wording ---------- */

const keyInput = z.object({ key: z.enum(EMAIL_KEYS) });
const contentInput = keyInput
  .extend({ content: z.unknown() })
  .transform(({ key, content }) => ({ key, content: emailContentSchema(key).parse(content) }));

export const listTemplates = createServerFn({ method: "GET" }).handler(async () => {
  const s = await load();
  return s.listTemplates(s.actor);
});

export const saveTemplate = createServerFn({ method: "POST" })
  .validator(contentInput)
  .handler(async ({ data }) => {
    const s = await load();
    await s.saveTemplate(s.actor, data.key, data.content);
    return { ok: true as const };
  });

export const resetTemplate = createServerFn({ method: "POST" })
  .validator(keyInput)
  .handler(async ({ data }) => {
    const s = await load();
    await s.saveTemplate(s.actor, data.key, null);
    return { ok: true as const };
  });

export const testTemplate = createServerFn({ method: "POST" })
  .validator(contentInput)
  .handler(async ({ data }) => {
    const s = await load();
    return s.testTemplate(s.actor, data.key, data.content);
  });

/* ---------- Forgotten passwords (no sign-in needed) ---------- */

/** Whether the portal can send email at all, so the page doesn't promise one that never comes. */
export const canEmail = createServerFn({ method: "GET" }).handler(async () => {
  const { mailConfigured } = await import("@juviki/core/mail.server");
  return mailConfigured();
});
