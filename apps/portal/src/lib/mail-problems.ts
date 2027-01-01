import type { MailResult } from "@juviki/core/mail.server";

import type { Text } from "@/lib/i18n";

type MailProblem = Extract<MailResult, { ok: false }>["problem"];

/** Why an email didn't go out, and what to check. */
export const MAIL_PROBLEMS: Record<MailProblem, Text> = {
  "no-provider": {
    en: "No email provider is in use. Add one under Providers › Email.",
    sw: "Hakuna mtoa huduma wa barua pepe anayetumika. Ongeza mmoja kwenye Watoa huduma › Barua pepe.",
  },
  "password-unreadable": {
    en: "The saved password can't be read any more. Edit the provider and type it again.",
    sw: "Nenosiri lililohifadhiwa halisomeki tena. Hariri mtoa huduma na uliandike upya.",
  },
  "sign-in": {
    en: "The mail server refused the username or password.",
    sw: "Seva ya barua pepe imekataa jina la mtumiaji au nenosiri.",
  },
  connection: {
    en: "The mail server could not be reached. Check the server name and port; it may also be down.",
    sw: "Seva ya barua pepe haipatikani. Hakiki jina la seva na port; huenda pia imezimika.",
  },
  encryption: {
    en: "A secure connection could not be made. Check the encryption setting and the server name.",
    sw: "Muunganisho salama umeshindikana. Hakiki usimbaji na jina la seva.",
  },
  refused: {
    en: "The mail server didn't accept the email. Check the sender and recipient addresses.",
    sw: "Seva ya barua pepe haikukubali barua pepe. Hakiki anwani ya mtumaji na mpokeaji.",
  },
};
