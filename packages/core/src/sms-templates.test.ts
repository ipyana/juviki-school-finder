import { describe, expect, it } from "vitest";

import {
  measureSms,
  renderSms,
  sampleSms,
  SMS_KEYS,
  SMS_MAX,
  SMS_TEMPLATES,
  smsWordingProblem,
  tidySms,
} from "./sms-templates";

describe("SMS templates", () => {
  it.each(SMS_KEYS)("%s: the built-in wording is valid and fits in one SMS", (key) => {
    const { content } = SMS_TEMPLATES[key];
    expect(smsWordingProblem(key, content)).toBeNull();
    expect(tidySms(content)).toBe(content);
    const sms = sampleSms(key, content);
    expect(sms).not.toMatch(/[{}]|undefined/);
    expect(measureSms(sms).length).toBeLessThanOrEqual(SMS_MAX);
  });

  it("refuses wording that loses the code or link, or has words it can't fill in", () => {
    expect(smsWordingProblem("sign_in_code", "Hello")).toEqual({ code: "missing", what: ["code"] });
    expect(smsWordingProblem("staff_invitation", "Join {days}")).toEqual({
      code: "missing",
      what: ["link"],
    });
    expect(smsWordingProblem("password_changed", "Hi {constructor}")).toEqual({
      code: "unknown",
      what: ["constructor"],
    });
    expect(smsWordingProblem("password_changed", "")).toEqual({ code: "empty" });
  });

  it("refuses what would be charged as more than one SMS", () => {
    expect(smsWordingProblem("password_changed", "a".repeat(160))).toBeNull();
    expect(smsWordingProblem("password_changed", "a".repeat(161))).toEqual({
      code: "long",
      length: 161,
    });
    // These take the room of two.
    expect(smsWordingProblem("password_changed", "€".repeat(81))).toMatchObject({ length: 162 });
    expect(smsWordingProblem("password_changed", "Done 👍")).toEqual({ code: "odd", what: ["👍"] });
  });

  it("makes curly quotes plain", () => {
    expect(tidySms(" wasn’t “you” –\n now… ")).toBe('wasn\'t "you" - now...');
  });

  it("doesn't fill in words that came from a value", () => {
    expect(renderSms("{link}", { link: "{code}", code: "1" })).toBe("{code}");
  });
});
