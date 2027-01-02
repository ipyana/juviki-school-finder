import { CODE_BY_HEADER } from "@juviki/core/two-step";

import { authClient } from "@/lib/auth-client";
import type { Text } from "@/lib/i18n";

export type CodeBy = "email" | "sms";

/** Where the code is, and how it was sent. */
export interface CodeState {
  by: CodeBy;
  at: "sending" | "sent" | "unclear" | "failed" | "too-many" | "expired";
  /** The end of the phone number it can be texted to; null when that isn't possible. */
  phoneEnd: string | null;
}

const OUTCOMES: Record<string, CodeState["at"]> = {
  INVALID_TWO_FACTOR_COOKIE: "expired",
  SMS_UNCLEAR: "unclear",
  SMS_TOO_MANY: "too-many",
};

/** Sends a code: to finish signing in, or (by email only) to turn two-step sign-in on. */
export async function requestCode(
  by: CodeBy = "email",
  knownPhoneEnd: string | null = null,
): Promise<CodeState> {
  const { data, error } = await authClient.twoFactor.sendOtp(
    {},
    by === "sms" ? { headers: { [CODE_BY_HEADER]: "sms" } } : {},
  );
  const answer = (data ?? error) as { phoneEnd?: string | null } | null;
  // Left out when the request was refused before anything was looked up.
  const phoneEnd = answer?.phoneEnd === undefined ? knownPhoneEnd : answer.phoneEnd;
  if (!error) return { by, at: "sent", phoneEnd };
  if (error.status === 429) return { by, at: "too-many", phoneEnd };
  return { by, at: OUTCOMES[error.code ?? ""] ?? "failed", phoneEnd };
}

const WRONG: Text = {
  en: "That code is not correct. Check it and try again.",
  sw: "Namba hiyo si sahihi. Ihakiki na ujaribu tena.",
};
const NEW_CODE: Text = {
  en: "That code no longer works. Ask for a new one.",
  sw: "Namba hiyo haifanyi kazi tena. Omba mpya.",
};

/** Why a code or password was refused, by the server's error code. */
export const CODE_PROBLEMS: Record<string, Text> = {
  INVALID_CODE: WRONG,
  INVALID_BACKUP_CODE: {
    en: "That backup code is not correct, or it has been used already.",
    sw: "Namba hiyo ya akiba si sahihi, au imeshatumika.",
  },
  OTP_HAS_EXPIRED: NEW_CODE,
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: {
    en: "Too many wrong codes. Go back, sign in again and use a new code.",
    sw: "Umekosea mara nyingi. Rudi, ingia tena na utumie namba mpya.",
  },
  ACCOUNT_TEMPORARILY_LOCKED: {
    en: "Too many wrong codes. Wait 15 minutes, then sign in again.",
    sw: "Umekosea mara nyingi. Subiri dakika 15, kisha ingia tena.",
  },
  INVALID_TWO_FACTOR_COOKIE: {
    en: "This took too long. Go back and sign in again.",
    sw: "Muda umeisha. Rudi na uingie tena.",
  },
  INVALID_PASSWORD: {
    en: "That password is not correct.",
    sw: "Nenosiri hilo si sahihi.",
  },
};

export const TRY_AGAIN: Text = {
  en: "That didn't work. Wait a few seconds and try again.",
  sw: "Imeshindikana. Subiri sekunde chache na ujaribu tena.",
};
