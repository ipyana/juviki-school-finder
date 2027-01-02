import { beforeEach, describe, expect, it } from "vitest";

import { deviceName } from "./device-name";
import {
  EMAIL_KEYS,
  EMAIL_TEMPLATES,
  fromParents,
  emailContentSchema,
  renderEmail,
  renderSample,
  unknownWords,
} from "./email-templates";
import { decryptSecret, encryptSecret } from "./secrets.server";

describe("email templates", () => {
  it.each(EMAIL_KEYS)("%s: the built-in wording is valid and fills in every word", (key) => {
    const { content } = EMAIL_TEMPLATES[key];
    expect(emailContentSchema(key).safeParse(content).success).toBe(true);
    const mail = renderSample(key, content, "https://portal.example");
    expect(mail.subject + mail.text).not.toMatch(/[{}]|undefined/);
  });

  it("keeps the link in the email even when the wording doesn't mention it", () => {
    const text = { en: "Hi", sw: "Habari" };
    const content = { subject: text, intro: text, button: text, outro: { en: "", sw: "" } };
    const mail = renderEmail("password_reset", content, { words: {}, link: "https://x.test/abc" });
    expect(mail.text).toContain("https://x.test/abc");
    expect(mail.html).toContain('href="https://x.test/abc"');
  });

  it("shows names as text, never as HTML or as further words to fill in", () => {
    const { content } = EMAIL_TEMPLATES.password_reset;
    const mail = renderEmail("password_reset", content, {
      words: { name: '<a href="https://evil.test">{minutes}</a>', minutes: "60" },
    });
    expect(mail.html).not.toContain("<a href");
    expect(mail.html).toContain("{minutes}&lt;/a&gt;");
  });

  it("drops the space before an empty name", () => {
    const { content } = EMAIL_TEMPLATES.invitation;
    expect(renderEmail("invitation", content, { words: { name: "" } }).text).toMatch(/^Hello,\n/);
  });

  it("finds words an email can't fill in", () => {
    const { content } = EMAIL_TEMPLATES.sign_in_alert;
    const edited = { ...content, outro: { en: "{nmae} {constructor}", sw: "{name}" } };
    expect(unknownWords("sign_in_alert", edited)).toEqual(["nmae", "constructor"]);
    expect(emailContentSchema("sign_in_alert").safeParse(edited).success).toBe(false);
  });
});

describe("what came in from parents", () => {
  it.each([
    [1, 0, "1 new application", "ombi jipya 1"],
    [0, 1, "1 new enquiry", "swali jipya 1"],
    [2, 3, "2 new applications and 3 new enquiries", "maombi mapya 2 na maswali mapya 3"],
  ])("%d applications, %d enquiries", (a, e, en, sw) => {
    expect(fromParents(a, e)).toEqual({ en, sw });
  });
});

describe("stored passwords", () => {
  beforeEach(() => {
    process.env["BETTER_AUTH_SECRET"] = "one";
  });

  it("can be read back only for the same row, with the same key, unchanged", () => {
    const stored = encryptSecret("pä$$word", "row-1");
    expect(stored).not.toContain("word");
    expect(decryptSecret(stored, "row-1")).toBe("pä$$word");
    expect(decryptSecret(stored, "row-2")).toBeNull();
    expect(decryptSecret(stored.slice(0, -2) + "AA", "row-1")).toBeNull();
    process.env["BETTER_AUTH_SECRET"] = "two";
    expect(decryptSecret(stored, "row-1")).toBeNull();
  });
});

describe("device names", () => {
  it.each([
    [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0",
      "Edge",
      "Windows",
    ],
    [
      "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
      "Samsung Internet",
      "Android",
    ],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      "Safari",
      "iPhone",
    ],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
      "Chrome",
      "Mac",
    ],
    ["curl/8.0", null, null],
  ])("%s", (agent, browser, system) => {
    expect(deviceName(agent)).toEqual({ browser, system });
  });
});
