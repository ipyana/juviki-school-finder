/* Codes for two-step sign-in. Safe to import in the browser. */

/** Set to "sms" on a request for a code, to get it by SMS instead of email. */
export const CODE_BY_HEADER = "x-juviki-code-by";

export const BACKUP_CODE_COUNT = 10;

/** No i, l, o, 0 or 1: they are easily mixed up on paper. */
export const BACKUP_CODE_LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";

/** A typed backup code the way it was made ("abcde-fghjk"), whatever spaces or capitals it has. */
export function tidyBackupCode(typed: string): string {
  const letters = typed.toLowerCase().replace(/[^a-z0-9]/g, "");
  return letters.length > 5 ? `${letters.slice(0, 5)}-${letters.slice(5)}` : letters;
}
