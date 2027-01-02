import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SmsProvider } from "./db/schema";
import { encryptSecret } from "./secrets.server";
import { smsNumber } from "./sms";
import { sendSmsThrough, smsAccount, smsDelivery } from "./sms.server";

const saved = vi.hoisted(() => [] as Record<string, unknown>[]);
vi.mock("./db/client.server", () => ({
  getDb: () => ({
    update: () => ({
      set: (values: Record<string, unknown>) => {
        saved.push(values);
        return { where: () => Promise.resolve() };
      },
    }),
  }),
}));

describe("smsNumber", () => {
  it.each(["0744 963 858", "+255 744 963 858", "255744963858", "744-963-858", "+255 (0)744963858"])(
    "reads %s",
    (typed) => expect(smsNumber(typed)).toBe("255744963858"),
  );
  it.each([
    "",
    "0222 123 456",
    "074496385",
    "07449638580",
    "+254 744 963 858",
    "0744963858, 0712345678",
  ])("refuses %s", (typed) => expect(smsNumber(typed)).toBeNull());
});

describe("Meseji", () => {
  const KEY = "zs_test";
  let provider: SmsProvider;
  const fetchMock = vi.fn<typeof fetch>();
  const answer = (status: number, body: unknown) =>
    fetchMock.mockResolvedValueOnce(
      new Response(typeof body === "string" ? body : JSON.stringify(body), { status }),
    );
  const send = () => sendSmsThrough(provider, "255744963858", "Hello");

  beforeEach(() => {
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    saved.length = 0;
    provider = {
      id: "one",
      name: "Meseji",
      service: "meseji",
      senderId: "JUVIKI",
      apiKeyEncrypted: encryptSecret(KEY, "one"),
      isActive: true,
      lastSentAt: null,
      lastFailedAt: null,
      lastError: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the way their documentation says", async () => {
    answer(200, { batch_id: "batch_1", total_recipients: 1, status: "queued" });
    expect(await send()).toEqual({ ok: true, batchId: "batch_1" });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://meseji.co.tz/api/v1/sms/send");
    expect(init).toMatchObject({ method: "POST", redirect: "error" });
    expect(new Headers(init?.headers).get("x-api-key")).toBe(KEY);
    expect(JSON.parse(String(init?.body))).toEqual({
      sender_id: "JUVIKI",
      message: "Hello",
      contacts: "255744963858",
    });
    expect(saved[0]).toHaveProperty("lastSentAt");
  });

  it.each([
    [401, { error: "Authentication required (Bearer Token or x-api-key)" }, "key-refused"],
    [400, { error: "Insufficient balance" }, "balance"],
    [403, { error: "Insufficient credits" }, "balance"],
    [400, { error: "Sender ID not approved" }, "refused"],
    [200, { status: "error", message: "Sender ID not approved" }, "refused"],
    [502, "<html>Bad gateway</html>", "unclear"],
    [200, "<html>Welcome</html>", "unclear"],
    [200, { status: "queued" }, "unclear"],
  ])("explains a %i answer to sending", async (status, body, problem) => {
    answer(status, body);
    expect(await send()).toMatchObject({ ok: false, problem });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(saved[0]).toHaveProperty("lastError");
  });

  it("tells an SMS that never left from one that may have", async () => {
    const failed = (code: string) =>
      new TypeError("fetch failed", { cause: Object.assign(new Error(code), { code }) });
    fetchMock.mockRejectedValueOnce(failed("ECONNREFUSED"));
    expect(await send()).toMatchObject({ problem: "connection" });
    fetchMock.mockRejectedValueOnce(failed("UND_ERR_SOCKET"));
    expect(await send()).toMatchObject({ problem: "unclear" });
    fetchMock.mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
    expect(await send()).toMatchObject({ problem: "unclear" });
  });

  it("never repeats the key in a message", async () => {
    answer(400, { error: `Unknown key ${KEY}` });
    expect(JSON.stringify([await send(), saved])).not.toContain(KEY);
  });

  it("calls nobody when the saved key can't be read", async () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "another-secret");
    expect(await send()).toMatchObject({ problem: "key-unreadable" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reads the balance and the best state of the sender ID", async () => {
    answer(200, { balance: 5000 });
    answer(200, [
      { sender_id: "MESEJI", status: "approved" },
      { sender_id: "Juviki", status: "sync_failed" },
      { sender_id: "Juviki", status: "approved" },
    ]);
    expect(await smsAccount(provider)).toEqual({
      ok: true,
      balance: 5000,
      senderStatus: "approved",
    });
  });

  it("says when the sender ID isn't in the account", async () => {
    answer(200, { balance: 0 });
    answer(200, [{ sender_id: "MESEJI", status: "approved" }]);
    expect(await smsAccount(provider)).toMatchObject({ balance: 0, senderStatus: null });
  });

  it("asks whether an SMS arrived", async () => {
    answer(200, { batch_id: "a/b", total_sent: 1, successful: 1, failed: 0 });
    expect(await smsDelivery(provider, "a/b")).toEqual({ ok: true, delivered: 1, failed: 0 });
    expect(fetchMock.mock.calls[0]![0]).toBe("https://meseji.co.tz/api/v1/sms/stats/a%2Fb");
  });
});
