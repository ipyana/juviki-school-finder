/*
 * The parts of each school website that staff can switch on and off, and the few blocks whose
 * wording they can change from the portal. The website keeps its built-in content as the
 * fallback: a section with no saved row is shown with the built-in text.
 */
import { z } from "zod";

export type Text = { en: string; sw: string };

export const SITE_PAGES = ["home", "about", "academics", "contact"] as const;
export type SitePage = (typeof SITE_PAGES)[number];

export const PAGE_NAMES: Record<SitePage, Text> = {
  home: { en: "Home page", sw: "Ukurasa wa mwanzo" },
  about: { en: "About us", sw: "Kuhusu sisi" },
  academics: { en: "Academics", sw: "Taaluma" },
  contact: { en: "Contact and footer", sw: "Mawasiliano na chini ya ukurasa" },
};

/** Which editor the portal opens for a section's wording (null: on/off only). */
export type SectionEditor = "welcome" | "stats" | "contact" | null;

export interface SectionDef {
  key: string;
  page: SitePage;
  name: Text;
  description: Text;
  editor: SectionEditor;
  /** False for sections that can be edited but not hidden (e.g. contact details). */
  canHide: boolean;
}

const s = (
  key: string,
  page: SitePage,
  name: Text,
  description: Text,
  editor: SectionEditor = null,
  canHide = true,
): SectionDef => ({ key, page, name, description, editor, canHide });

/** In page order. Keys are stored in the database: never rename one. */
export const SITE_SECTIONS: SectionDef[] = [
  s(
    "home.hero",
    "home",
    { en: "Hero slides", sw: "Picha kuu" },
    { en: "The large rotating photos at the top.", sw: "Picha kubwa zinazozunguka juu." },
  ),
  s(
    "home.quick_links",
    "home",
    { en: "Quick links", sw: "Viungo vya haraka" },
    {
      en: "Admissions, apply, academics and visit cards.",
      sw: "Kadi za udahili, kuomba, taaluma na kutembelea.",
    },
  ),
  s(
    "home.welcome",
    "home",
    { en: "Head teacher's welcome", sw: "Karibu ya mwalimu mkuu" },
    { en: "Name, role and welcome message.", sw: "Jina, cheo na ujumbe wa karibu." },
    "welcome",
  ),
  s(
    "home.stats",
    "home",
    { en: "Numbers band", sw: "Takwimu" },
    {
      en: "Pupils, teachers, years and pass rate. Also shown on About us.",
      sw: "Wanafunzi, walimu, miaka na ufaulu. Pia huonekana Kuhusu sisi.",
    },
    "stats",
  ),
  s(
    "home.programmes",
    "home",
    { en: "Programmes", sw: "Programu" },
    { en: "Pre-primary and primary classes.", sw: "Madarasa ya awali na msingi." },
  ),
  s(
    "home.features",
    "home",
    { en: "Why choose us", sw: "Kwa nini sisi" },
    { en: "The reasons parents choose the school.", sw: "Sababu wazazi huchagua shule." },
  ),
  s(
    "home.news_events",
    "home",
    { en: "News and events", sw: "Taarifa na matukio" },
    {
      en: "The latest news (from Website › News) and upcoming events.",
      sw: "Taarifa za karibuni na matukio yajayo.",
    },
  ),
  s(
    "home.gallery",
    "home",
    { en: "Photo gallery", sw: "Picha" },
    { en: "Photos from Website › Photos.", sw: "Picha kutoka Tovuti › Picha." },
  ),
  s(
    "home.testimonials",
    "home",
    { en: "Parents' words", sw: "Maneno ya wazazi" },
    { en: "Rotating quotes from parents.", sw: "Nukuu za wazazi." },
  ),
  s(
    "home.cta",
    "home",
    { en: "Apply banner", sw: "Bango la kuomba" },
    { en: "The call to apply at the bottom.", sw: "Mwaliko wa kuomba chini kabisa." },
  ),
  s(
    "about.story",
    "about",
    { en: "Our story", sw: "Historia yetu" },
    { en: "How the school started.", sw: "Jinsi shule ilivyoanza." },
  ),
  s(
    "about.mission",
    "about",
    { en: "Mission and vision", sw: "Dhamira na dira" },
    { en: "The two statement cards.", sw: "Kadi mbili za dhamira na dira." },
  ),
  s(
    "about.values",
    "about",
    { en: "Our values", sw: "Maadili yetu" },
    { en: "The values we teach.", sw: "Maadili tunayofundisha." },
  ),
  s(
    "about.promise",
    "about",
    { en: "Our promise", sw: "Ahadi yetu" },
    { en: "Tall photos with captions.", sw: "Picha ndefu zenye maelezo." },
  ),
  s(
    "about.team",
    "about",
    { en: "Our team", sw: "Timu yetu" },
    {
      en: "Published profiles from Website › Staff profiles.",
      sw: "Wasifu uliochapishwa kutoka Tovuti › Wafanyakazi.",
    },
  ),
  s(
    "about.stats",
    "about",
    { en: "Numbers band", sw: "Takwimu" },
    { en: "Uses the numbers from the home page.", sw: "Hutumia takwimu za ukurasa wa mwanzo." },
  ),
  s(
    "academics.curriculum",
    "academics",
    { en: "Curriculum", sw: "Mtaala" },
    { en: "What children learn.", sw: "Watoto wanachojifunza." },
  ),
  s(
    "academics.routine",
    "academics",
    { en: "Daily routine and clubs", sw: "Ratiba na shughuli za ziada" },
    {
      en: "A typical day and activities beyond the classroom.",
      sw: "Siku ya kawaida na shughuli za ziada.",
    },
  ),
  s(
    "site.contact",
    "contact",
    { en: "Contact details", sw: "Mawasiliano" },
    {
      en: "Email, address, opening hours and social links, shown on the Contact page, header and footer.",
      sw: "Barua pepe, anwani, saa na mitandao ya kijamii.",
    },
    "contact",
    false,
  ),
];

export const SECTION_KEYS = SITE_SECTIONS.map((d) => d.key);
export const sectionDef = (key: string) => SITE_SECTIONS.find((d) => d.key === key);

const line = (max: number) => z.string().trim().max(max);
const link = z.union([z.literal(""), z.url().max(300)]);

export const welcomeContentSchema = z.object({
  name: line(120).min(1),
  role_en: line(120).min(1),
  role_sw: line(120).min(1),
  /** Paragraphs separated by a blank line. */
  message_en: line(4000).min(1),
  message_sw: line(4000).min(1),
  sign_off_en: line(120),
  sign_off_sw: line(120),
});

export const statsContentSchema = z.object({
  pupils: z.number().int().min(0).max(100000),
  teachers: z.number().int().min(0).max(10000),
  years: z.number().int().min(0).max(500),
  pass_rate: z.number().int().min(0).max(100),
});

export const contactContentSchema = z.object({
  email: z.union([z.literal(""), z.email().max(200)]),
  address_en: line(300),
  address_sw: line(300),
  hours_en: line(200),
  hours_sw: line(200),
  facebook: link,
  instagram: link,
  youtube: link,
  whatsapp: link,
});

export type WelcomeContent = z.infer<typeof welcomeContentSchema>;
export type StatsContent = z.infer<typeof statsContentSchema>;
export type ContactContent = z.infer<typeof contactContentSchema>;

export const EDITOR_SCHEMAS = {
  welcome: welcomeContentSchema,
  stats: statsContentSchema,
  contact: contactContentSchema,
} as const;

/** Saved state of one section; missing sections are on with built-in wording. */
/** Saved wording: a flat record of text, numbers and switches (every editor's shape is flat). */
export type SectionContentValue = Record<string, string | number | boolean | null>;

export interface SiteSectionState {
  enabled: boolean;
  content: SectionContentValue | null;
}
export type SiteSections = Record<string, SiteSectionState>;

export function isSectionOn(sections: SiteSections | undefined, key: string): boolean {
  return sections?.[key]?.enabled ?? true;
}

/** The section's saved wording if it is valid for its editor, otherwise null. */
export function sectionContent<E extends Exclude<SectionEditor, null>>(
  sections: SiteSections | undefined,
  key: string,
  editor: E,
): z.infer<(typeof EDITOR_SCHEMAS)[E]> | null {
  const raw = sections?.[key]?.content;
  if (!raw) return null;
  const parsed = EDITOR_SCHEMAS[editor].safeParse(raw);
  return parsed.success ? (parsed.data as z.infer<(typeof EDITOR_SCHEMAS)[E]>) : null;
}
