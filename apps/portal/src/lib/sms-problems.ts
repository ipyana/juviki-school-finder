import type { SmsProblem } from "@juviki/core/sms.server";

import type { Text } from "@/lib/i18n";

/** Why the portal refused to send an SMS at all. */
export const SMS_NOT_TRIED: Record<"no-provider" | "too-many", Text> = {
  "no-provider": {
    en: "SMS isn't set up in the portal.",
    sw: "SMS haijawekwa kwenye portal.",
  },
  "too-many": {
    en: "Too many SMS were asked for. Try again later; each one costs money.",
    sw: "SMS nyingi mno zimeombwa. Jaribu tena baadaye; kila moja inagharimu.",
  },
};

/** Why an SMS didn't go out or the company couldn't be asked, and what to check. */
export const SMS_PROBLEMS: Record<SmsProblem, Text> = {
  "key-unreadable": {
    en: "The saved API key can't be read any more. Type it again below and save.",
    sw: "API key iliyohifadhiwa haisomeki tena. Iandike upya hapa chini na uhifadhi.",
  },
  "key-refused": {
    en: "The SMS company refused the API key. Check that it was copied whole and is still active there.",
    sw: "Kampuni ya SMS imekataa API key. Hakiki kuwa umeinakili yote na bado inatumika kwao.",
  },
  balance: {
    en: "The balance at the SMS company looks too low. Top up there and try again.",
    sw: "Salio kwenye kampuni ya SMS linaonekana halitoshi. Ongeza salio kwao na ujaribu tena.",
  },
  connection: {
    en: "The SMS company could not be reached, so nothing was sent. It may be down; try again later.",
    sw: "Kampuni ya SMS haipatikani, hivyo hakuna kilichotumwa. Huenda imezimika; jaribu baadaye.",
  },
  unclear: {
    en: "The SMS company gave no clear answer, so the SMS may or may not have gone out. Check the phone before sending again.",
    sw: "Kampuni ya SMS haikujibu kwa uhakika, hivyo SMS huenda imetumwa au la. Angalia simu kabla ya kutuma tena.",
  },
  refused: {
    en: "The SMS company didn't accept this. Check the sender ID and the phone number.",
    sw: "Kampuni ya SMS haikukubali. Hakiki Sender ID na namba ya simu.",
  },
};

/** The same for an SMS the portal sends by itself, which has more ways to go wrong. */
export const smsProblem = (code: SmsProblem | keyof typeof SMS_NOT_TRIED): Text =>
  code === "no-provider" || code === "too-many" ? SMS_NOT_TRIED[code] : SMS_PROBLEMS[code];
