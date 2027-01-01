import { authClient } from "@/lib/auth-client";
import type { Text } from "@/lib/i18n";

/** Where the emailed code is. */
export type CodeEmail = "sending" | "sent" | "failed" | "too-many" | "expired";

/** Emails a code: to finish signing in, or to turn two-step sign-in on. */
export async function requestCode(): Promise<CodeEmail> {
  const { error } = await authClient.twoFactor.sendOtp();
  if (!error) return "sent";
  if (error.status === 429) return "too-many";
  return error.code === "INVALID_TWO_FACTOR_COOKIE" ? "expired" : "failed";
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
