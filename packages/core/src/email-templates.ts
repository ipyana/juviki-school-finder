/*
 * The emails the portal sends: built-in wording, and how wording becomes an email. Super admins
 * change the wording in the portal; changed wording is stored in `email_templates`. People's
 * language isn't known, so every email carries English first and Swahili below it.
 * Safe to import in the browser: the portal draws its preview with the same code.
 */
import { z } from "zod";

import type { Text } from "./site-content/fields";

/** Stored in the database: never rename one. */
export const EMAIL_KEYS = [
  "invitation",
  "password_reset",
  "password_changed",
  "sign_in_alert",
  "one_time_code",
  "two_step_off",
  "account_changed",
  "new_from_parent",
  "backup_failed",
] as const;
export type EmailKey = (typeof EMAIL_KEYS)[number];

/** The wording of one email. {words} in braces are filled in when it is sent. */
export interface EmailContent {
  subject: Text;
  /** Above the button, code or details. */
  intro: Text;
  button: Text;
  /** Below them. */
  outro: Text;
}

interface EmailTemplate {
  name: Text;
  /** When it is sent. */
  when: Text;
  /** Words staff may use in braces, with an example for previews. */
  words: Record<string, { label: Text; sample: Text }>;
  /** What sits between intro and outro. Always there, so an edit can't lose the link or code. */
  shows: { button: boolean; code: boolean; details: boolean };
  content: EmailContent;
}

const same = (s: string): Text => ({ en: s, sw: s });
const NO_TEXT = same("");
const NAME = { label: { en: "Their name", sw: "Jina lake" }, sample: same("Asha Mushi") };
const MINUTES = {
  label: { en: "Minutes it works for", sw: "Dakika za kutumika" },
  sample: same("60"),
};

export const EMAIL_TEMPLATES: Record<EmailKey, EmailTemplate> = {
  invitation: {
    name: { en: "Staff invitation", sw: "Mwaliko wa mfanyakazi" },
    when: {
      en: "When someone is invited in Users and roles.",
      sw: "Mtu anapoalikwa kwenye Watumiaji na majukumu.",
    },
    words: {
      name: NAME,
      inviter: {
        label: { en: "Who invited them", sw: "Aliyemwalika" },
        sample: same("Juma Mwakalinga"),
      },
      role: {
        label: { en: "Their role", sw: "Jukumu lake" },
        sample: { en: "website editor", sw: "mhariri wa tovuti" },
      },
      place: { label: { en: "The school", sw: "Shule" }, sample: same("Riverside") },
      days: { label: { en: "Days the link works", sw: "Siku za kiungo" }, sample: same("7") },
    },
    shows: { button: true, code: false, details: false },
    content: {
      subject: {
        en: "Your invitation to the JUVIKI Schools portal",
        sw: "Mwaliko wako wa portal ya JUVIKI Schools",
      },
      intro: {
        en: "Hello {name},\n\n{inviter} has invited you to the JUVIKI Schools staff portal as {role} for {place}.\n\nChoose your password to get started. The link works for {days} days.",
        sw: "Habari {name},\n\n{inviter} amekualika kwenye portal ya wafanyakazi wa JUVIKI Schools kama {role}, {place}.\n\nChagua nenosiri lako ili kuanza. Kiungo kinafanya kazi kwa siku {days}.",
      },
      button: { en: "Choose your password", sw: "Chagua nenosiri" },
      outro: {
        en: "If you weren't expecting this, you can ignore this email.",
        sw: "Kama hukutarajia barua pepe hii, unaweza kuipuuza.",
      },
    },
  },
  password_reset: {
    name: { en: "Reset password", sw: "Kuweka nenosiri jipya" },
    when: {
      en: 'When someone uses "Forgot your password?" on the sign-in page.',
      sw: 'Mtu anapotumia "Umesahau nenosiri?" kwenye ukurasa wa kuingia.',
    },
    words: { name: NAME, minutes: MINUTES },
    shows: { button: true, code: false, details: false },
    content: {
      subject: {
        en: "Reset your JUVIKI portal password",
        sw: "Weka nenosiri jipya la portal ya JUVIKI",
      },
      intro: {
        en: "Hello {name},\n\nWe received a request to reset your password for the JUVIKI Schools staff portal. The link works once, for {minutes} minutes.",
        sw: "Habari {name},\n\nTumepokea ombi la kubadilisha nenosiri lako la portal ya wafanyakazi wa JUVIKI Schools. Kiungo kinafanya kazi mara moja, ndani ya dakika {minutes}.",
      },
      button: { en: "Choose a new password", sw: "Chagua nenosiri jipya" },
      outro: {
        en: "If you didn't ask for this, ignore this email. Your password stays the same.",
        sw: "Kama hukuomba, puuza barua pepe hii. Nenosiri lako halitabadilika.",
      },
    },
  },
  password_changed: {
    name: { en: "Password changed", sw: "Nenosiri limebadilishwa" },
    when: {
      en: "After a password is changed or reset.",
      sw: "Baada ya nenosiri kubadilishwa.",
    },
    words: {
      name: NAME,
      time: {
        label: { en: "Date and time", sw: "Tarehe na saa" },
        sample: same("01 Jan 2027, 20:15"),
      },
    },
    shows: { button: true, code: false, details: false },
    content: {
      subject: {
        en: "Your JUVIKI portal password was changed",
        sw: "Nenosiri lako la portal ya JUVIKI limebadilishwa",
      },
      intro: {
        en: "Hello {name},\n\nThe password of your JUVIKI Schools portal account was changed on {time} (Tanzania time). If this was you, there is nothing to do.\n\nIf it wasn't you, reset your password now and tell a super admin.",
        sw: "Habari {name},\n\nNenosiri la akaunti yako ya portal ya JUVIKI Schools limebadilishwa {time} (saa za Tanzania). Kama ni wewe, huhitaji kufanya chochote.\n\nKama si wewe, weka nenosiri jipya sasa na umjulishe msimamizi mkuu.",
      },
      button: { en: "Reset your password", sw: "Weka nenosiri jipya" },
      outro: NO_TEXT,
    },
  },
  sign_in_alert: {
    name: { en: "New sign-in", sw: "Kuingia kupya" },
    when: {
      en: "When someone signs in from a browser or device they haven't used before. Shows the device, date, time and approximate city.",
      sw: "Mtu anapoingia kwa kivinjari au kifaa kipya. Huonyesha kifaa, tarehe, saa na mji wa makadirio.",
    },
    words: { name: NAME },
    shows: { button: true, code: false, details: true },
    content: {
      subject: {
        en: "New sign-in to your JUVIKI portal account",
        sw: "Kuingia kupya kwenye akaunti yako ya portal ya JUVIKI",
      },
      intro: {
        en: "Hello {name},\n\nYour JUVIKI Schools portal account was just used to sign in from a new device.",
        sw: "Habari {name},\n\nAkaunti yako ya portal ya JUVIKI Schools imetumika kuingia kwa kifaa kipya.",
      },
      button: { en: "This wasn't me: reset password", sw: "Si mimi: weka nenosiri jipya" },
      outro: {
        en: "If this was you, there is nothing to do.",
        sw: "Kama ni wewe, huhitaji kufanya chochote.",
      },
    },
  },
  one_time_code: {
    name: { en: "One-time code (OTP)", sw: "Namba ya mara moja (OTP)" },
    when: {
      en: "When someone with two-step sign-in signs in, and when they turn it on.",
      sw: "Mtu mwenye kuingia kwa hatua mbili anapoingia, na anapoiwasha.",
    },
    words: { name: NAME, minutes: { ...MINUTES, sample: same("10") } },
    shows: { button: false, code: true, details: false },
    content: {
      subject: { en: "Your JUVIKI portal code", sw: "Namba yako ya portal ya JUVIKI" },
      intro: {
        en: "Hello {name},\n\nThis is your code for the JUVIKI Schools staff portal. It works for {minutes} minutes.",
        sw: "Habari {name},\n\nHii ni namba yako ya portal ya wafanyakazi wa JUVIKI Schools. Inafanya kazi kwa dakika {minutes}.",
      },
      button: NO_TEXT,
      outro: {
        en: "Never share this code. Nobody from JUVIKI Schools will ask you for it.\n\nIf you didn't ask for it, someone else may know your password. Change it now.",
        sw: "Usimpe mtu yeyote namba hii. Hakuna mtu wa JUVIKI Schools atakayekuomba.\n\nKama hukuiomba, huenda mtu mwingine anajua nenosiri lako. Libadilishe sasa.",
      },
    },
  },
  two_step_off: {
    name: { en: "Two-step sign-in turned off", sw: "Kuingia kwa hatua mbili kumezimwa" },
    when: {
      en: "After someone turns off two-step sign-in on their account.",
      sw: "Baada ya mtu kuzima kuingia kwa hatua mbili kwenye akaunti yake.",
    },
    words: {
      name: NAME,
      time: {
        label: { en: "Date and time", sw: "Tarehe na saa" },
        sample: same("01 Jan 2027, 20:15"),
      },
    },
    shows: { button: true, code: false, details: false },
    content: {
      subject: {
        en: "Two-step sign-in was turned off",
        sw: "Kuingia kwa hatua mbili kumezimwa",
      },
      intro: {
        en: "Hello {name},\n\nTwo-step sign-in was turned off for your JUVIKI Schools portal account on {time} (Tanzania time). Your password alone is now enough to sign in. If this was you, there is nothing to do.\n\nIf it wasn't you, reset your password now and turn it on again.",
        sw: "Habari {name},\n\nKuingia kwa hatua mbili kumezimwa kwenye akaunti yako ya portal ya JUVIKI Schools {time} (saa za Tanzania). Sasa nenosiri pekee linatosha kuingia. Kama ni wewe, huhitaji kufanya chochote.\n\nKama si wewe, weka nenosiri jipya sasa na uiwashe tena.",
      },
      button: { en: "Reset your password", sw: "Weka nenosiri jipya" },
      outro: NO_TEXT,
    },
  },
  account_changed: {
    name: { en: "Account changed", sw: "Akaunti imebadilishwa" },
    when: {
      en: "When someone's role is added or removed, or their phone number changes. Shows what changed, who did it and when.",
      sw: "Jukumu la mtu linapoongezwa au kuondolewa, au namba yake ya simu inapobadilika. Huonyesha kilichobadilika, aliyebadilisha na muda.",
    },
    words: { name: NAME },
    shows: { button: true, code: false, details: true },
    content: {
      subject: {
        en: "Your JUVIKI portal account was changed",
        sw: "Akaunti yako ya portal ya JUVIKI imebadilishwa",
      },
      intro: {
        en: "Hello {name},\n\nSomething changed on your JUVIKI Schools portal account.",
        sw: "Habari {name},\n\nKuna mabadiliko kwenye akaunti yako ya portal ya JUVIKI Schools.",
      },
      button: { en: "Open your account", sw: "Fungua akaunti yako" },
      outro: {
        en: "If you weren't expecting this, change your password and tell a super admin.",
        sw: "Kama hukutarajia mabadiliko haya, badilisha nenosiri lako na umjulishe msimamizi mkuu.",
      },
    },
  },
  new_from_parent: {
    name: { en: "New enquiry or application", sw: "Swali au ombi jipya" },
    when: {
      en: "When a parent writes through a school's website. Goes to that school's admins and admissions officers, or to the super admins if it has none. At most one email every 15 minutes for each school.",
      sw: "Mzazi anapoandika kupitia tovuti ya shule. Huenda kwa wasimamizi na maafisa udahili wa shule hiyo, au kwa wasimamizi wakuu kama haina. Si zaidi ya barua pepe moja kila dakika 15 kwa kila shule.",
    },
    words: {
      name: NAME,
      school: { label: { en: "The school", sw: "Shule" }, sample: same("Riverside") },
      what: {
        label: { en: "What came in", sw: "Kilichopokelewa" },
        sample: fromParents(1, 2),
      },
    },
    shows: { button: true, code: false, details: false },
    content: {
      subject: {
        en: "{school}: {what} from the website",
        sw: "{school}: {what} kutoka tovuti",
      },
      intro: {
        en: "Hello {name},\n\n{school} has received {what} through its website. A parent is waiting for an answer.",
        sw: "Habari {name},\n\n{school} imepokea {what} kupitia tovuti yake. Mzazi anasubiri jibu.",
      },
      button: { en: "Read it in the portal", sw: "Soma kwenye portal" },
      outro: {
        en: "Parents' details are only in the portal, to keep them private.",
        sw: "Taarifa za wazazi zipo kwenye portal tu, ili zibaki siri.",
      },
    },
  },
  backup_failed: {
    name: { en: "Backup failed", sw: "Nakala ya akiba imeshindikana" },
    when: {
      en: "When the nightly backup outside the server fails twice in a row, or none has finished for 27 hours. Goes to super admins, once until a backup works again.",
      sw: "Nakala ya akiba ya kila usiku nje ya seva inaposhindikana mara mbili mfululizo, au hakuna iliyokamilika kwa saa 27. Huenda kwa wasimamizi wakuu, mara moja hadi nakala ifanikiwe tena.",
    },
    words: { name: NAME },
    shows: { button: false, code: false, details: true },
    content: {
      subject: {
        en: "JUVIKI backup is not working",
        sw: "Nakala ya akiba ya JUVIKI haifanyi kazi",
      },
      intro: {
        en: "Hello {name},\n\nThe nightly backup of the JUVIKI Schools database and photos is not working. The website and portal still work, but anything saved since the last good backup would be lost if the server broke.",
        sw: "Habari {name},\n\nNakala ya akiba ya kila usiku ya data na picha za JUVIKI Schools haifanyi kazi. Tovuti na portal bado zinafanya kazi, lakini vilivyohifadhiwa baada ya nakala nzuri ya mwisho vitapotea seva ikiharibika.",
      },
      button: NO_TEXT,
      outro: {
        en: "It tries again every hour. Ask whoever looks after the server to check the log of the offsite-backup container. You won't get another email about this until a backup has worked and failed again.",
        sw: "Inajaribu tena kila saa. Mwombe anayesimamia seva aangalie log ya container ya offsite-backup. Hutapata barua pepe nyingine kuhusu hili hadi nakala ifanikiwe kisha ishindikane tena.",
      },
    },
  },
};

/** "1 new application and 2 new enquiries" */
export function fromParents(applications: number, enquiries: number): Text {
  const en = [
    applications && `${applications} new application${applications === 1 ? "" : "s"}`,
    enquiries && `${enquiries} new ${enquiries === 1 ? "enquiry" : "enquiries"}`,
  ];
  const sw = [
    applications && (applications === 1 ? "ombi jipya 1" : `maombi mapya ${applications}`),
    enquiries && (enquiries === 1 ? "swali jipya 1" : `maswali mapya ${enquiries}`),
  ];
  return { en: en.filter(Boolean).join(" and "), sw: sw.filter(Boolean).join(" na ") };
}

/** Words in braces that this email can't fill in, e.g. a misspelt {nmae}. */
export function unknownWords(key: EmailKey, content: EmailContent): string[] {
  const text = Object.values(content).flatMap((t: Text) => [t.en, t.sw]);
  const used = text.flatMap((t) => [...t.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!));
  return [...new Set(used)].filter((w) => !Object.hasOwn(EMAIL_TEMPLATES[key].words, w));
}

const text = (max: number, min = 1) =>
  z.object({
    en: z.string().trim().min(min).max(max),
    sw: z.string().trim().min(min).max(max),
  });

/** Checks edited wording of one email before it is saved. */
export function emailContentSchema(key: EmailKey) {
  return z
    .object({
      subject: text(150),
      intro: text(3000),
      button: text(60, EMAIL_TEMPLATES[key].shows.button ? 1 : 0),
      outro: text(3000, 0),
    })
    .refine((c) => unknownWords(key, c).length === 0, "Unknown words in braces");
}

export interface EmailDetail {
  label: Text;
  value: Text;
}

/** What is filled in when an email is sent. Plain strings are the same in both languages. */
export interface EmailValues {
  words: Record<string, string | Text>;
  link?: string;
  code?: string;
  details?: EmailDetail[];
  /** A small line under everything, for a credit the data's licence asks for. */
  credit?: { text: string; url: string };
}

type Lang = keyof Text;

const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/** Fills in {words}. An empty one also takes the space before it: "Hello {name}," is "Hello,". */
function fill(template: string, words: EmailValues["words"], lang: Lang): string {
  return template.replace(/( ?)\{([^{}]*)\}/g, (_, space: string, word: string) => {
    const value = Object.hasOwn(words, word) ? words[word]! : "";
    const shown = typeof value === "string" ? value : value[lang];
    return shown ? space + shown : "";
  });
}

const GREEN = "#17603f";
const P = 'style="margin:0 0 16px;font-size:16px;line-height:1.55"';

function paragraphs(value: string) {
  return value
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((p) => `<p ${P}>${escape(p.trim()).replaceAll("\n", "<br>")}</p>`)
    .join("");
}

/** The finished email: English, then Swahili, as HTML and as plain text. */
export function renderEmail(key: EmailKey, content: EmailContent, values: EmailValues) {
  const { shows } = EMAIL_TEMPLATES[key];
  const html: string[] = [];
  const plain: string[] = [];
  for (const lang of ["en", "sw"] as const) {
    const intro = fill(content.intro[lang], values.words, lang);
    const outro = fill(content.outro[lang], values.words, lang);
    const button = fill(content.button[lang], values.words, lang);
    const parts = [paragraphs(intro)];
    const lines = [intro];
    if (shows.details && values.details?.length) {
      const rows = values.details.map(
        (d) =>
          `<tr><td style="padding:6px 16px 6px 0;color:#5b6b62;vertical-align:top">${escape(d.label[lang])}</td><td style="padding:6px 0;font-weight:600">${escape(d.value[lang])}</td></tr>`,
      );
      parts.push(
        `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:15px;line-height:1.4">${rows.join("")}</table>`,
      );
      lines.push(values.details.map((d) => `${d.label[lang]}: ${d.value[lang]}`).join("\n"));
    }
    if (shows.code && values.code) {
      parts.push(
        `<p style="margin:0 0 16px;font-size:30px;font-weight:700;letter-spacing:6px;font-family:Consolas,Menlo,monospace">${escape(values.code)}</p>`,
      );
      lines.push(values.code);
    }
    if (shows.button && values.link) {
      parts.push(
        `<p style="margin:0 0 16px"><a href="${escape(values.link)}" style="display:inline-block;background:${GREEN};color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:12px 22px;border-radius:8px">${escape(button)}</a></p>`,
      );
      lines.push(`${button}:\n${values.link}`);
    }
    parts.push(paragraphs(outro));
    if (outro.trim()) lines.push(outro);
    html.push(`<div lang="${lang}">${parts.join("")}</div>`);
    plain.push(lines.join("\n\n"));
  }
  const rule = '<hr style="border:0;border-top:1px solid #dfe3da;margin:8px 0 24px">';
  const small = 'style="margin:16px 0 0;font-size:12px;line-height:1.5;color:#5b6b62"';
  const fallback =
    shows.button && values.link
      ? `<p ${small}>If the button doesn't work, open / Kama kitufe hakifanyi kazi, fungua: <span style="word-break:break-all">${escape(values.link)}</span></p>`
      : "";
  const credit = values.credit
    ? `<p ${small}><a href="${escape(values.credit.url)}" style="color:#5b6b62">${escape(values.credit.text)}</a></p>`
    : "";
  if (values.credit) plain.push(`${values.credit.text}: ${values.credit.url}`);

  const subjects = (["en", "sw"] as const).map((lang) =>
    fill(content.subject[lang], values.words, lang).replace(/\s+/g, " ").trim(),
  );
  return {
    subject: [...new Set(subjects)].join(" / "),
    text: plain.join("\n\n----------\n\n"),
    html: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#f5f3ea"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ea"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;font-family:'Nunito Sans',Arial,sans-serif;color:#1c2b23;text-align:left"><tr><td style="background:${GREEN};color:#ffffff;padding:18px 28px;border-radius:12px 12px 0 0;font-family:Georgia,serif;font-size:20px;font-weight:700">JUVIKI Schools</td></tr><tr><td style="padding:28px">${html.join(rule)}${fallback}${credit}</td></tr></table></td></tr></table></body></html>`,
  };
}

/** The email with example values, for previews and test sends. */
export function renderSample(key: EmailKey, content: EmailContent, portalUrl: string) {
  const { words } = EMAIL_TEMPLATES[key];
  return renderEmail(key, content, {
    words: Object.fromEntries(Object.entries(words).map(([k, w]) => [k, w.sample])),
    link: portalUrl,
    code: "482 913",
    details: sampleDetails(key),
  });
}

const SAMPLE_TIME = "01 Jan 2027, 20:15";

function sampleDetails(key: EmailKey): EmailDetail[] {
  if (key === "account_changed")
    return accountDetails({
      change: { en: "Role added", sw: "Jukumu limeongezwa" },
      value: { en: "Website editor, Riverside", sw: "Mhariri wa tovuti, Riverside" },
      by: "Juma Mwakalinga",
      time: SAMPLE_TIME,
    });
  if (key === "backup_failed") return backupDetails({ last: SAMPLE_TIME, since: SAMPLE_TIME });
  return signInDetails({
    browser: "Chrome",
    system: "Android",
    time: SAMPLE_TIME,
    city: "Mbeya, Tanzania",
  });
}

/** A time that is already Tanzania time. */
const atTime = (time: string): EmailDetail => ({
  label: { en: "Date and time", sw: "Tarehe na saa" },
  value: { en: `${time} (Tanzania time)`, sw: `${time} (saa za Tanzania)` },
});

/** The lines of an "account changed" email. */
export function accountDetails(input: {
  change: Text;
  value: Text;
  by: string;
  time: string;
}): EmailDetail[] {
  return [
    { label: input.change, value: input.value },
    { label: { en: "Changed by", sw: "Aliyebadilisha" }, value: same(input.by) },
    atTime(input.time),
  ];
}

/** The lines of a "backup failed" email; times are Tanzania time, null when there is none. */
export function backupDetails(input: { last: string | null; since: string | null }): EmailDetail[] {
  const none = { en: "None yet", sw: "Hakuna bado" };
  return [
    {
      label: { en: "Last good backup", sw: "Nakala nzuri ya mwisho" },
      value: input.last ? same(input.last) : none,
    },
    ...(input.since
      ? [{ label: { en: "Failing since", sw: "Inashindikana tangu" }, value: same(input.since) }]
      : []),
  ];
}

/** The lines of a new sign-in email. */
export function signInDetails(input: {
  browser: string | null;
  system: string | null;
  /** Already in Tanzania time. */
  time: string;
  /** From the internet address, so only a rough guess; null when unknown. */
  city: string | null;
}): EmailDetail[] {
  const { browser, system, time, city } = input;
  const device: Text =
    browser && system
      ? { en: `${browser} on ${system}`, sw: `${browser} kwenye ${system}` }
      : browser || system
        ? same(browser ?? system ?? "")
        : { en: "Unknown device", sw: "Kifaa kisichojulikana" };
  return [
    { label: { en: "Device", sw: "Kifaa" }, value: device },
    atTime(time),
    {
      label: { en: "Approximate place", sw: "Mahali (makadirio)" },
      value: city ? same(city) : { en: "Unknown", sw: "Haijulikani" },
    },
  ];
}
