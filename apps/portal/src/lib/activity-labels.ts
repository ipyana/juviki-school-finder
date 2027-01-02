/* Turns activity log entries into words: what happened, where, and which fields changed. */
import type { ActivityAction, ActivityKind, Change } from "@juviki/core/activity";
import { ROLE_NAMES, type Role } from "@juviki/core/roles";
import type { Field } from "@juviki/core/site-content/fields";
import { LINK_TARGETS } from "@juviki/core/site-content/links";
import { NEW_SCHOOL_FIELDS, SCHOOL_FIELDS } from "@juviki/core/site-content/school-form";
import { pageFormFields } from "@juviki/core/site-content/pages";
import { sectionDef } from "@juviki/core/site-sections";

import type { Text } from "@/lib/i18n";

export const ACTION_NAMES: Record<ActivityAction, Text> = {
  created: { en: "Published new", sw: "Amechapisha kipya" },
  updated: { en: "Published changes", sw: "Amechapisha mabadiliko" },
  deleted: { en: "Deleted", sw: "Amefuta" },
  draft_saved: { en: "Saved a draft", sw: "Amehifadhi rasimu" },
  draft_discarded: { en: "Discarded a draft", sw: "Ametupa rasimu" },
  shown: { en: "Switched on", sw: "Amewasha" },
  hidden: { en: "Switched off", sw: "Amezima" },
  reset: { en: "Went back to built-in content", sw: "Amerudisha maudhui ya awali" },
  photo_added: { en: "Added a photo to the library", sw: "Ameongeza picha kwenye maktaba" },
  photo_renamed: { en: "Renamed a library photo", sw: "Amebadili jina la picha ya maktaba" },
  photo_removed: { en: "Removed a photo from the library", sw: "Ameondoa picha kwenye maktaba" },
  school_added: { en: "Added a school", sw: "Ameongeza shule" },
  school_changed: { en: "Changed a school's details", sw: "Amebadilisha taarifa za shule" },
  school_published: { en: "Published a school's website", sw: "Amechapisha tovuti ya shule" },
  school_hidden: { en: "Hid a school's website", sw: "Ameficha tovuti ya shule" },
  school_deleted: { en: "Deleted a school", sw: "Amefuta shule" },
  invited: { en: "Invited", sw: "Amealika" },
  invite_cancelled: { en: "Cancelled invitation", sw: "Ameghairi mwaliko" },
  invite_accepted: { en: "Accepted invitation", sw: "Amekubali mwaliko" },
  role_added: { en: "Added a role", sw: "Ameongeza jukumu" },
  role_removed: { en: "Removed a role", sw: "Ameondoa jukumu" },
  provider_added: { en: "Added an email provider", sw: "Ameongeza mtoa huduma wa barua pepe" },
  provider_changed: {
    en: "Changed an email provider",
    sw: "Amebadilisha mtoa huduma wa barua pepe",
  },
  provider_activated: { en: "Switched email to", sw: "Amehamishia barua pepe kwa" },
  provider_removed: { en: "Removed an email provider", sw: "Ameondoa mtoa huduma wa barua pepe" },
  sms_provider_added: { en: "Added an SMS provider", sw: "Ameongeza mtoa huduma wa SMS" },
  sms_provider_changed: { en: "Changed an SMS provider", sw: "Amebadilisha mtoa huduma wa SMS" },
  sms_provider_activated: { en: "Switched SMS to", sw: "Amehamishia SMS kwa" },
  sms_provider_removed: { en: "Removed an SMS provider", sw: "Ameondoa mtoa huduma wa SMS" },
  template_changed: {
    en: "Changed the wording of an email",
    sw: "Amebadilisha maneno ya barua pepe",
  },
  template_reset: {
    en: "Went back to the built-in wording of an email",
    sw: "Amerudisha maneno ya awali ya barua pepe",
  },
  sms_template_changed: { en: "Changed the wording of an SMS", sw: "Amebadilisha maneno ya SMS" },
  sms_template_reset: {
    en: "Went back to the built-in wording of an SMS",
    sw: "Amerudisha maneno ya awali ya SMS",
  },
  phone_confirmed: { en: "Confirmed a phone number for", sw: "Amethibitisha namba ya simu ya" },
  phone_removed: { en: "Removed the phone number of", sw: "Ameondoa namba ya simu ya" },
  two_step_on: {
    en: "Turned on two-step sign-in for",
    sw: "Amewasha kuingia kwa hatua mbili kwa",
  },
  two_step_off: {
    en: "Turned off two-step sign-in for",
    sw: "Amezima kuingia kwa hatua mbili kwa",
  },
  backup_codes_renewed: {
    en: "Made new backup codes for",
    sw: "Ametengeneza namba mpya za akiba kwa",
  },
  backup_code_used: {
    en: "Signed in with a backup code as",
    sw: "Ameingia kwa namba ya akiba kama",
  },
};

export const KIND_NAMES: Record<ActivityKind, Text> = {
  section: { en: "Pages and sections", sw: "Kurasa na sehemu" },
  admissions: { en: "Admissions text", sw: "Maandishi ya udahili" },
  news: { en: "News", sw: "Taarifa" },
  fee: { en: "Fees", sw: "Ada" },
  photo: { en: "Gallery", sw: "Matunzio ya picha" },
  staff: { en: "Staff profiles", sw: "Wafanyakazi" },
  page: { en: "Extra pages", sw: "Kurasa za ziada" },
  library_photo: { en: "Photo library", sw: "Maktaba ya picha" },
  school: { en: "School details", sw: "Taarifa za shule" },
  user: { en: "Users and roles", sw: "Watumiaji na majukumu" },
  email_provider: { en: "Email providers", sw: "Watoa huduma wa barua pepe" },
  email_template: { en: "Email templates", sw: "Violezo vya barua pepe" },
  sms_provider: { en: "SMS providers", sw: "Watoa huduma wa SMS" },
  sms_template: { en: "SMS templates", sw: "Violezo vya SMS" },
};

const EN: Text = { en: "English", sw: "Kiingereza" };
const SW: Text = { en: "Swahili", sw: "Kiswahili" };
const HEADING: Text = { en: "Heading", sw: "Kichwa" };
const TEXT: Text = { en: "Text", sw: "Maandishi" };
const PHOTO: Text = { en: "Photo", sw: "Picha" };

/** Columns of the item tables, without the En or Sw ending. */
const COLUMNS: Record<string, Text> = {
  title: HEADING,
  body: TEXT,
  label: { en: "Fee name", sw: "Jina la ada" },
  details: { en: "Details", sw: "Maelezo" },
  caption: { en: "Caption", sw: "Maelezo" },
  role: { en: "Role", sw: "Jukumu" },
  bio: { en: "Short bio", sw: "Maelezo mafupi" },
  name: { en: "Full name", sw: "Jina kamili" },
  phone: { en: "Phone number", sw: "Namba ya simu" },
  amount: { en: "Amount (TZS)", sw: "Kiasi (TZS)" },
  publishedOn: { en: "News date", sw: "Tarehe ya taarifa" },
  isPublished: { en: "Show on the website", sw: "Onyesha kwenye tovuti" },
  sortOrder: { en: "Order", sw: "Mpangilio" },
  photoPath: PHOTO,
  storagePath: PHOTO,
};

export const EMAIL_PARTS: Record<string, Text> = {
  subject: { en: "Subject", sw: "Mada" },
  intro: { en: "Opening text", sw: "Maandishi ya mwanzo" },
  button: { en: "Button", sw: "Kitufe" },
  outro: { en: "Closing text", sw: "Maandishi ya mwisho" },
};

export const PROVIDER_FIELDS: Record<string, Text> = {
  name: { en: "Provider name", sw: "Jina la mtoa huduma" },
  host: { en: "Mail server (SMTP)", sw: "Seva ya barua pepe (SMTP)" },
  port: { en: "Port", sw: "Port" },
  security: { en: "Encryption", sw: "Usimbaji" },
  username: { en: "Username", sw: "Jina la mtumiaji" },
  password: { en: "Password", sw: "Nenosiri" },
  fromName: { en: "Sender name", sw: "Jina la mtumaji" },
  fromAddress: { en: "Sender address", sw: "Anwani ya mtumaji" },
  active: { en: "In use", sw: "Inayotumika" },
};

export const SMS_PROVIDER_FIELDS: Record<string, Text> = {
  name: { en: "Provider name", sw: "Jina la mtoa huduma" },
  service: { en: "SMS company", sw: "Kampuni ya SMS" },
  apiKey: { en: "API key", sw: "API key" },
  senderId: { en: "Sender ID", sw: "Sender ID" },
  active: { en: "In use", sw: "Inayotumika" },
};

const join = (parts: Text[]): Text => ({
  en: parts.map((p) => p.en).join(" › "),
  sw: parts.map((p) => p.sw).join(" › "),
});
const plain = (s: string): Text => ({ en: s, sw: s });

/** Names a changed value, e.g. "Slides › 2 › Heading › English". */
export function changeLabel(kind: ActivityKind, key: string, change: Change): Text {
  if (kind === "library_photo") return { en: "Name", sw: "Jina" };
  if (kind === "email_provider") {
    const field = String(change.path[0]);
    return PROVIDER_FIELDS[field] ?? plain(field);
  }
  if (kind === "sms_provider") {
    const field = String(change.path[0]);
    return SMS_PROVIDER_FIELDS[field] ?? plain(field);
  }
  if (kind === "sms_template") return TEXT;
  if (kind === "email_template") {
    const part = String(change.path[0]);
    return join([EMAIL_PARTS[part] ?? plain(part), change.path[1] === "sw" ? SW : EN]);
  }
  if (kind === "school") {
    if (change.path[0] === "ownAddress") {
      return { en: "Uses its own web address", sw: "Inatumia anwani yake ya tovuti" };
    }
    return pathLabel([...SCHOOL_FIELDS, ...NEW_SCHOOL_FIELDS], change.path);
  }
  if (kind === "page" && change.path[0] !== "isPublished") {
    const path = change.path[0] === "content" ? change.path.slice(1) : change.path;
    return pathLabel(pageFormFields("school"), path);
  }
  if (kind !== "section") {
    const column = String(change.path[0]);
    const base = COLUMNS[column];
    if (base) return base;
    const language = column.endsWith("En") ? EN : column.endsWith("Sw") ? SW : null;
    const name = COLUMNS[column.slice(0, -2)];
    return name && language ? join([name, language]) : plain(column);
  }
  return pathLabel(sectionDef(key)?.fields ?? [], change.path);
}

/** Names a place inside a form, e.g. "Menu › #2 › Goes to". */
export function pathLabel(formFields: Field[], path: PropertyKey[]): Text {
  const parts: Text[] = [];
  let fields = formFields;
  for (const step of path) {
    if (typeof step === "number") {
      parts.push(plain(`#${step + 1}`));
      continue;
    }
    const field = fields.find((f) => f.key === step);
    if (field) {
      parts.push(field.label);
      fields = field.kind === "group" ? field.fields : field.kind === "list" ? field.item : [];
    } else if (step === "en") parts.push(EN);
    else if (step === "sw") parts.push(SW);
    else if (step === "alt") parts.push({ en: "Description", sw: "Maelezo" });
    else if (step === "src") parts.push({ en: "Picture", sw: "Picha" });
    else parts.push(plain(String(step)));
  }
  return join(parts);
}

/** A changed value as staff know it, or null when it was empty. */
export function changeValue(change: Change, value: string | null): Text | null {
  if (value === null) return null;
  const last = change.path.at(-1);
  if (last === "role" && value in ROLE_NAMES) return ROLE_NAMES[value as Role];
  if (last === "password" || last === "apiKey")
    return { en: "Changed (not shown)", sw: "Imebadilishwa (haionyeshwi)" };
  if (value === "true") return { en: "Yes", sw: "Ndiyo" };
  if (value === "false") return { en: "No", sw: "Hapana" };
  // An uploaded file's address says nothing to a reader.
  if (last === "photoPath" || last === "storagePath" || value.startsWith("/media/"))
    return { en: "An uploaded picture", sw: "Picha iliyopakiwa" };
  if (value.startsWith("builtin:")) return { en: "A built-in picture", sw: "Picha ya awali" };
  return linkNames(value);
}

const TARGET_NAMES = new Map(
  [...LINK_TARGETS.school, ...LINK_TARGETS.group].map((t) => [t.value, t.label]),
);

/** Puts page names in place of the codes links are stored as. */
function linkNames(value: string): Text {
  const name = (lang: "en" | "sw") =>
    value.replace(/\b(?:site|school|page):[a-z0-9-]+/g, (code) =>
      code.startsWith("page:")
        ? { en: "an extra page", sw: "ukurasa wa ziada" }[lang]
        : code.startsWith("school:")
          ? { en: `the school “${code.slice(7)}”`, sw: `shule “${code.slice(7)}”` }[lang]
          : (TARGET_NAMES.get(code)?.[lang] ?? code),
    );
  return { en: name("en"), sw: name("sw") };
}
