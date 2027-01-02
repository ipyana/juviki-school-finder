/* SMS companies the portal can send through, and phone numbers. Safe to import in the browser. */

/** Stored in the database: never rename one. Each one's API is in sms.server.ts. */
export const SMS_SERVICES = ["meseji"] as const;
export type SmsService = (typeof SMS_SERVICES)[number];

export const SMS_SERVICE_NAMES: Record<SmsService, string> = { meseji: "Meseji" };

/**
 * A Tanzanian mobile number as SMS companies want it ("255744963858"), from the ways people type
 * one: 0744 963 858, +255 744 963 858, 744963858. Null when it isn't one.
 */
export function smsNumber(typed: string): string | null {
  const digits = typed.replace(/[\s().-]/g, "").replace(/^\+/, "");
  const local = /^(?:2550?|0)?([67]\d{8})$/.exec(digits)?.[1];
  return local ? `255${local}` : null;
}

/** "255744963858" as people read it: "+255 744 963 858". */
export const showSmsNumber = (phone: string) =>
  phone.replace(/^(\d{3})(\d{3})(\d{3})(\d{3})$/, "+$1 $2 $3 $4");
