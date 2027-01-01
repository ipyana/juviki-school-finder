/*
 * Every part of the websites that staff can switch on or off and edit. Each section owns some
 * top-level keys of the site's content (`paths`) and describes their shape (`fields`). Saved
 * content replaces those keys; anything not saved keeps the built-in version.
 *
 * Keys are stored in the database: never rename one.
 */
import { z } from "zod";

import type { SchoolInfo } from "../schools";
import { fillMissing, objectSchema, type Field, type JsonValue, type Text } from "./fields";
import type { SiteScope } from "./links";

export type { SiteScope };

export const SITE_PAGES = [
  "home",
  "about",
  "academics",
  "apply",
  "contact",
  "menus",
  "branding",
] as const;
export type SitePage = (typeof SITE_PAGES)[number];

export const PAGE_NAMES: Record<SitePage, Text> = {
  home: { en: "Home page", sw: "Ukurasa wa mwanzo" },
  about: { en: "About us", sw: "Kuhusu sisi" },
  academics: { en: "Academics", sw: "Taaluma" },
  apply: { en: "Apply online", sw: "Omba nafasi" },
  contact: { en: "Contact and footer", sw: "Mawasiliano na chini ya ukurasa" },
  menus: { en: "Menus and page titles", sw: "Menyu na vichwa vya kurasa" },
  branding: { en: "Logo and pictures", sw: "Nembo na picha" },
};

export interface SectionDef {
  key: string;
  scope: SiteScope;
  page: SitePage;
  name: Text;
  description: Text;
  /** False for parts that can be edited but not hidden (contact details, logo). */
  canHide: boolean;
  /** Content keys this section edits; empty for on/off only. */
  fields: Field[];
  /** False when nothing on the page itself would look different, so there is nothing to preview. */
  canPreview: boolean;
}

const t = (en: string, sw: string): Text => ({ en, sw });

/* ---------- Reusable field sets ---------- */

const heading = (): Field[] => [
  { key: "eyebrow", label: t("Small heading", "Kichwa kidogo"), kind: "text" },
  { key: "title", label: t("Heading", "Kichwa"), kind: "text" },
];

/** The heading above a section, as its own group of fields. */
const headingGroup = (key: string, withLead = false, extra: Field[] = []): Field => ({
  key,
  label: t("Section heading", "Kichwa cha sehemu"),
  kind: "group",
  fields: [
    ...heading(),
    ...(withLead
      ? [
          {
            key: "lead",
            label: t("Introduction", "Utangulizi"),
            kind: "longtext",
            max: 600,
          } as Field,
        ]
      : []),
    ...extra,
  ],
});

const linkCard = (key: string, label: Text, max = 200): Field => ({
  key,
  label,
  kind: "group",
  fields: [
    { key: "title", label: t("Title", "Kichwa"), kind: "text" },
    { key: "body", label: t("Text", "Maandishi"), kind: max > 200 ? "longtext" : "text", max },
  ],
});

const introGroup = (key: string): Field => ({
  key,
  label: t("Page heading", "Kichwa cha ukurasa"),
  kind: "group",
  fields: [
    ...heading(),
    { key: "lead", label: t("Introduction", "Utangulizi"), kind: "longtext", max: 600 },
  ],
});

const iconList = (key: string, label: Text): Field => ({
  key,
  label,
  kind: "list",
  itemTitle: "text",
  max: 12,
  item: [
    { key: "icon", label: t("Icon", "Alama"), kind: "icon" },
    { key: "text", label: t("Text", "Maandishi"), kind: "text" },
  ],
});

const featureList = (key: string): Field => ({
  key,
  label: t("Items", "Vipengele"),
  kind: "list",
  itemTitle: "title",
  max: 12,
  item: [
    { key: "icon", label: t("Icon", "Alama"), kind: "icon" },
    { key: "title", label: t("Title", "Kichwa"), kind: "text" },
    { key: "body", label: t("Description", "Maelezo"), kind: "longtext", max: 500 },
  ],
});

const numbersList = (key: string): Field => ({
  key,
  label: t("Numbers", "Takwimu"),
  kind: "list",
  itemTitle: "label",
  max: 6,
  item: [
    { key: "value", label: t("Number", "Namba"), kind: "number", max: 1_000_000 },
    {
      key: "suffix",
      label: t("After the number (e.g. + or %)", "Baada ya namba (mf. + au %)"),
      kind: "plain",
      optional: true,
      max: 3,
    },
    { key: "label", label: t("Label", "Maelezo"), kind: "text" },
  ],
});

const promiseGroup: Field = {
  key: "promise",
  label: t("Our promise", "Ahadi yetu"),
  kind: "group",
  fields: [
    ...heading(),
    {
      key: "items",
      label: t("Photos", "Picha"),
      kind: "list",
      itemTitle: "caption",
      max: 8,
      item: [
        { key: "caption", label: t("Caption", "Maelezo"), kind: "text" },
        { key: "photo", label: t("Photo", "Picha"), kind: "photo" },
      ],
    },
  ],
};

const social: Field = {
  key: "social",
  label: t("Social media links", "Mitandao ya kijamii"),
  help: t(
    "Full links, e.g. https://facebook.com/yourschool or https://wa.me/255700000000. Leave empty to hide the icon.",
    "Viungo kamili, mfano https://facebook.com/shuleyako au https://wa.me/255700000000. Acha wazi kuficha alama.",
  ),
  kind: "group",
  fields: [
    { key: "facebook", label: t("Facebook", "Facebook"), kind: "plain", format: "url" },
    { key: "instagram", label: t("Instagram", "Instagram"), kind: "plain", format: "url" },
    { key: "youtube", label: t("YouTube", "YouTube"), kind: "plain", format: "url" },
    { key: "whatsapp", label: t("WhatsApp", "WhatsApp"), kind: "plain", format: "url" },
  ],
};

const logo: Field = {
  key: "branding",
  label: t("Logo", "Nembo"),
  kind: "group",
  fields: [
    {
      key: "logo",
      label: t("Logo", "Nembo"),
      help: t(
        "A square PNG or WebP with a transparent background looks best. Leave empty to use the crest.",
        "PNG au WebP ya mraba isiyo na rangi nyuma inapendeza zaidi. Acha wazi kutumia nembo ya awali.",
      ),
      kind: "image",
      optional: true,
    },
  ],
};

/** A menu entry; with `children`, an entry that opens a small menu of its own. */
const menuLink = (scope: SiteScope, children = false): Field[] => [
  { key: "label", label: t("Words in the menu", "Maneno kwenye menyu"), kind: "text", max: 40 },
  {
    key: "link",
    label: t("Goes to", "Inaelekea"),
    kind: "link",
    scope,
    ...(children
      ? {
          optional: true,
          help: t(
            "Can be left empty when there are links under it.",
            "Inaweza kuachwa wazi kama kuna viungo chini yake.",
          ),
        }
      : {}),
  },
  ...(children
    ? [
        {
          key: "children",
          label: t("Links under it", "Viungo chini yake"),
          kind: "list",
          itemTitle: "label",
          max: 10,
          item: menuLink(scope),
        } as Field,
      ]
    : []),
];

const menuHelp = t(
  "A link to an extra page disappears by itself while that page is hidden.",
  "Kiungo cha ukurasa wa ziada hujiondoa chenyewe ukurasa huo ukiwa umefichwa.",
);

const mainMenu = (scope: SiteScope): Field[] => [
  {
    key: "menu",
    label: t("Menu", "Menyu"),
    help: menuHelp,
    kind: "list",
    itemTitle: "label",
    min: 1,
    max: 7,
    item: menuLink(scope, true),
  },
  {
    key: "menuButton",
    label: t("Yellow button", "Kitufe cha njano"),
    kind: "group",
    fields: menuLink(scope),
  },
];

const footerLinks = (scope: SiteScope): Field[] => [
  { key: "footerLinksHeading", label: t("Heading", "Kichwa"), kind: "text", max: 40 },
  {
    key: "footerLinks",
    label: t("Links", "Viungo"),
    kind: "list",
    itemTitle: "label",
    max: 12,
    item: menuLink(scope),
  },
];

/** The tab title and description of each built-in page. */
const pageTitles = (pages: [key: string, name: Text][]): Field[] => [
  {
    key: "pageTitles",
    label: t("Page titles", "Vichwa vya kurasa"),
    help: t(
      "Leave the Swahili empty to use the English. Shared links and Google always use the English.",
      "Acha Kiswahili wazi kutumia Kiingereza. Viungo vinavyoshirikiwa na Google hutumia Kiingereza daima.",
    ),
    kind: "group",
    fields: pages.map(([key, name]) => ({
      key,
      label: name,
      kind: "group" as const,
      fields: [
        { key: "title", label: t("Title", "Kichwa"), kind: "text", max: 120, optional: "sw" },
        {
          key: "description",
          label: t("Description", "Maelezo"),
          kind: "longtext",
          max: 300,
          optional: "sw",
        },
      ] as Field[],
    })),
  },
];

const titlesDescription = t(
  "What the browser tab, Google and shared links call each page.",
  "Jina la kila ukurasa kwenye kivinjari, Google na viungo vinavyoshirikiwa.",
);

/* ---------- Sections ---------- */

const s = (
  scope: SiteScope,
  key: string,
  page: SitePage,
  name: Text,
  description: Text,
  fields: Field[] = [],
  canHide = true,
  canPreview = true,
): SectionDef => ({ key, scope, page, name, description, fields, canHide, canPreview });

export const SITE_SECTIONS: SectionDef[] = [
  // Each school's site: home page
  s(
    "school",
    "home.hero",
    "home",
    t("Hero slides", "Picha kuu"),
    t("The large rotating photos at the top.", "Picha kubwa zinazozunguka juu."),
    [
      {
        key: "heroSlides",
        label: t("Slides", "Slaidi"),
        kind: "list",
        itemTitle: "title",
        min: 1,
        max: 6,
        item: [
          { key: "image", label: t("Photo", "Picha"), kind: "image" },
          { key: "eyebrow", label: t("Small heading", "Kichwa kidogo"), kind: "text" },
          { key: "title", label: t("Heading", "Kichwa"), kind: "text" },
          { key: "body", label: t("Text", "Maandishi"), kind: "longtext", max: 500 },
        ],
      },
    ],
  ),
  s(
    "school",
    "home.quick_links",
    "home",
    t("Quick links", "Viungo vya haraka"),
    t(
      "Admissions, apply, academics and visit cards.",
      "Kadi za udahili, kuomba, taaluma na kutembelea.",
    ),
    [
      {
        key: "quickLinks",
        label: t("Cards", "Kadi"),
        help: t(
          "Each card keeps its own link; change what it says.",
          "Kila kadi inabaki na kiungo chake; badilisha maandishi.",
        ),
        kind: "group",
        fields: [
          linkCard("admissions", t("Admissions card", "Kadi ya udahili")),
          linkCard("academics", t("Academics card", "Kadi ya taaluma")),
          linkCard("apply", t("Apply online card", "Kadi ya kuomba")),
          linkCard("visit", t("Visit us card", "Kadi ya kutembelea")),
        ],
      },
    ],
  ),
  s(
    "school",
    "home.welcome",
    "home",
    t("Head teacher's welcome", "Karibu ya mwalimu mkuu"),
    t("Photo, name, role and welcome message.", "Picha, jina, cheo na ujumbe wa karibu."),
    [
      headingGroup("welcomeHeading"),
      {
        key: "welcome",
        label: t("Welcome", "Karibu"),
        kind: "group",
        fields: [
          { key: "photo", label: t("Photo", "Picha"), kind: "photo" },
          { key: "name", label: t("Name", "Jina"), kind: "plain", max: 120 },
          { key: "role", label: t("Role", "Cheo"), kind: "text" },
          { key: "paragraphs", label: t("Message", "Ujumbe"), kind: "paragraphs" },
          { key: "signOff", label: t("Sign-off", "Hitimisho"), kind: "text", optional: true },
        ],
      },
    ],
  ),
  s(
    "school",
    "home.stats",
    "home",
    t("Numbers band", "Takwimu"),
    t(
      "Pupils, teachers, years and pass rate. Also shown on About us.",
      "Wanafunzi, walimu, miaka na ufaulu. Pia huonekana Kuhusu sisi.",
    ),
    [numbersList("stats")],
  ),
  s(
    "school",
    "home.programmes",
    "home",
    t("Programmes", "Programu"),
    t("Pre-primary and primary classes.", "Madarasa ya awali na msingi."),
    [
      headingGroup("programmesHeading", true),
      {
        key: "programmes",
        label: t("Programmes", "Programu"),
        kind: "list",
        itemTitle: "title",
        max: 6,
        item: [
          { key: "image", label: t("Photo", "Picha"), kind: "image" },
          { key: "title", label: t("Name", "Jina"), kind: "text" },
          { key: "ages", label: t("Ages or classes", "Umri au madarasa"), kind: "text" },
          { key: "body", label: t("Description", "Maelezo"), kind: "longtext", max: 600 },
        ],
      },
    ],
  ),
  s(
    "school",
    "home.features",
    "home",
    t("Why choose us", "Kwa nini sisi"),
    t("The reasons parents choose the school.", "Sababu wazazi huchagua shule."),
    [headingGroup("featuresHeading"), featureList("features")],
  ),
  s(
    "school",
    "home.news_events",
    "home",
    t("News and events", "Taarifa na matukio"),
    t(
      "Upcoming events. The news comes from Website › News.",
      "Matukio yajayo. Taarifa hutoka Tovuti › Taarifa.",
    ),
    [
      headingGroup("newsHeading", false, [
        { key: "eventsTitle", label: t("Events heading", "Kichwa cha matukio"), kind: "text" },
      ]),
      {
        key: "events",
        label: t("Events", "Matukio"),
        kind: "list",
        itemTitle: "title",
        max: 12,
        item: [
          { key: "date", label: t("Date", "Tarehe"), kind: "date" },
          { key: "title", label: t("Event", "Tukio"), kind: "text" },
          { key: "time", label: t("Time", "Muda"), kind: "text" },
          { key: "place", label: t("Place", "Mahali"), kind: "text" },
        ],
      },
    ],
  ),
  s(
    "school",
    "home.gallery",
    "home",
    t("Photo gallery", "Picha"),
    t("The photos come from Website › Gallery.", "Picha hutoka Tovuti › Matunzio ya picha."),
    [headingGroup("galleryHeading")],
  ),
  s(
    "school",
    "home.testimonials",
    "home",
    t("Parents' words", "Maneno ya wazazi"),
    t("Rotating quotes from parents.", "Nukuu za wazazi."),
    [
      headingGroup("testimonialsHeading"),
      {
        key: "testimonials",
        label: t("Quotes", "Nukuu"),
        kind: "list",
        itemTitle: "name",
        max: 12,
        item: [
          { key: "name", label: t("Name", "Jina"), kind: "plain", max: 120 },
          { key: "relation", label: t("Who they are", "Ni nani"), kind: "text" },
          { key: "quote", label: t("Quote", "Nukuu"), kind: "longtext", max: 600 },
        ],
      },
    ],
  ),
  s(
    "school",
    "home.cta",
    "home",
    t("Apply banner", "Bango la kuomba"),
    t("The call to apply at the bottom.", "Mwaliko wa kuomba chini kabisa."),
    [
      {
        key: "cta",
        label: t("Apply banner", "Bango la kuomba"),
        kind: "group",
        fields: [
          { key: "eyebrow", label: t("Small heading", "Kichwa kidogo"), kind: "text" },
          { key: "title", label: t("Heading", "Kichwa"), kind: "text" },
          { key: "body", label: t("Text", "Maandishi"), kind: "text", max: 300 },
          {
            key: "applyLabel",
            label: t("Apply button", "Kitufe cha kuomba"),
            kind: "text",
            max: 40,
          },
          {
            key: "visitLabel",
            label: t("Visit button", "Kitufe cha kutembelea"),
            kind: "text",
            max: 40,
          },
        ],
      },
    ],
  ),
  // About us
  s(
    "school",
    "about.intro",
    "about",
    t("Page heading", "Kichwa cha ukurasa"),
    t("The heading at the top of the page.", "Kichwa juu ya ukurasa."),
    [introGroup("aboutIntro")],
    false,
  ),
  s(
    "school",
    "about.story",
    "about",
    t("Our story", "Historia yetu"),
    t(
      "The heading beside the welcome message text (edit that text under Home › Welcome message).",
      "Kichwa kando ya ujumbe wa karibu (hariri maandishi hayo kwenye Mwanzo › Ujumbe wa karibu).",
    ),
    [headingGroup("story")],
  ),
  s(
    "school",
    "about.mission",
    "about",
    t("Mission and vision", "Dhamira na dira"),
    t("The two statement cards.", "Kadi mbili za dhamira na dira."),
    [
      {
        key: "missionVision",
        label: t("Mission and vision", "Dhamira na dira"),
        kind: "group",
        fields: [
          linkCard("mission", t("Mission", "Dhamira"), 600),
          linkCard("vision", t("Vision", "Dira"), 600),
        ],
      },
    ],
  ),
  s(
    "school",
    "about.values",
    "about",
    t("Our values", "Maadili yetu"),
    t("The values we teach.", "Maadili tunayofundisha."),
    [
      {
        key: "values",
        label: t("Our values", "Maadili yetu"),
        kind: "group",
        fields: [...heading(), iconList("items", t("Values", "Maadili"))],
      },
    ],
  ),
  s(
    "school",
    "about.promise",
    "about",
    t("Our promise", "Ahadi yetu"),
    t("Tall photos with captions.", "Picha ndefu zenye maelezo."),
    [promiseGroup],
  ),
  s(
    "school",
    "about.team",
    "about",
    t("Our team", "Timu yetu"),
    t(
      "Published profiles from Website › Staff profiles.",
      "Wasifu uliochapishwa kutoka Tovuti › Wafanyakazi.",
    ),
    [headingGroup("teamHeading")],
  ),
  s(
    "school",
    "about.stats",
    "about",
    t("Numbers band", "Takwimu"),
    t("Uses the numbers from the home page.", "Hutumia takwimu za ukurasa wa mwanzo."),
  ),
  // Academics
  s(
    "school",
    "academics.intro",
    "academics",
    t("Page heading", "Kichwa cha ukurasa"),
    t("The heading at the top of the page.", "Kichwa juu ya ukurasa."),
    [introGroup("academicsIntro")],
    false,
  ),
  s(
    "school",
    "academics.curriculum",
    "academics",
    t("Curriculum", "Mtaala"),
    t("What children learn.", "Watoto wanachojifunza."),
    [
      {
        key: "curriculum",
        label: t("Curriculum", "Mtaala"),
        kind: "group",
        fields: [
          ...heading(),
          {
            key: "stages",
            label: t("Stages", "Hatua"),
            kind: "list",
            itemTitle: "title",
            min: 1,
            max: 6,
            item: [
              { key: "title", label: t("Stage", "Hatua"), kind: "text" },
              { key: "classes", label: t("Classes", "Madarasa"), kind: "text" },
              {
                key: "items",
                label: t("Subjects", "Masomo"),
                kind: "list",
                itemTitle: "text",
                max: 20,
                item: [{ key: "text", label: t("Subject", "Somo"), kind: "text" }],
              },
            ],
          },
        ],
      },
    ],
  ),
  s(
    "school",
    "academics.routine",
    "academics",
    t("Daily routine and clubs", "Ratiba na shughuli za ziada"),
    t(
      "A typical day and activities beyond the classroom.",
      "Siku ya kawaida na shughuli za ziada.",
    ),
    [
      {
        key: "routine",
        label: t("Daily routine", "Ratiba ya kila siku"),
        kind: "group",
        fields: [
          ...heading(),
          {
            key: "day",
            label: t("Times", "Muda"),
            kind: "list",
            itemTitle: "time",
            max: 16,
            item: [
              { key: "time", label: t("Time", "Saa"), kind: "plain", max: 20 },
              { key: "text", label: t("What happens", "Kinachofanyika"), kind: "text" },
            ],
          },
        ],
      },
      {
        key: "beyond",
        label: t("Beyond the classroom", "Nje ya darasa"),
        kind: "group",
        fields: [...heading(), iconList("items", t("Activities", "Shughuli"))],
      },
    ],
  ),
  // Headings of the application and contact pages
  s(
    "school",
    "apply.intro",
    "apply",
    t("Page heading", "Kichwa cha ukurasa"),
    t("The heading at the top of the page.", "Kichwa juu ya ukurasa."),
    [introGroup("applyIntro")],
    false,
  ),
  s(
    "school",
    "contact.intro",
    "contact",
    t("Page heading", "Kichwa cha ukurasa"),
    t("The heading at the top of the Contact page.", "Kichwa juu ya ukurasa wa Mawasiliano."),
    [introGroup("contactIntro")],
    false,
  ),
  // Contact, menus, logo
  s(
    "school",
    "site.contact",
    "contact",
    t("Contact details", "Mawasiliano"),
    t(
      "Phone, email, address, opening hours and social links, shown on the Contact page, header and footer.",
      "Simu, barua pepe, anwani, saa na mitandao ya kijamii.",
    ),
    [
      {
        key: "contact",
        label: t("Contact details", "Mawasiliano"),
        kind: "group",
        fields: [
          {
            key: "email",
            label: t("School email", "Barua pepe ya shule"),
            kind: "plain",
            format: "email",
          },
          {
            key: "phone",
            label: t("School phone", "Simu ya shule"),
            help: t(
              "With the country code, e.g. +255765408208. It changes everywhere on the website, the main JUVIKI page too. The WhatsApp link below is separate.",
              "Pamoja na +255, mfano +255765408208. Hubadilika kila mahali kwenye tovuti, pamoja na ukurasa mkuu wa JUVIKI. Kiungo cha WhatsApp hapa chini hubadilishwa peke yake.",
            ),
            kind: "plain",
            format: "phone",
            required: true,
          },
          { key: "address", label: t("Address", "Anwani"), kind: "text", max: 300 },
          { key: "hours", label: t("Opening hours", "Saa za kazi"), kind: "text" },
          social,
        ],
      },
    ],
    false,
  ),
  s(
    "school",
    "site.menu",
    "menus",
    t("Main menu", "Menyu kuu"),
    t(
      "The links and the button at the top of every page.",
      "Viungo na kitufe juu ya kila ukurasa.",
    ),
    mainMenu("school"),
    false,
  ),
  s(
    "school",
    "site.footer_links",
    "menus",
    t("Footer links", "Viungo vya chini"),
    t("The list of links at the bottom of every page.", "Orodha ya viungo chini ya kila ukurasa."),
    footerLinks("school"),
    false,
  ),
  s(
    "school",
    "site.titles",
    "menus",
    t("Page titles", "Vichwa vya kurasa"),
    titlesDescription,
    pageTitles([
      ["home", t("Home page", "Ukurasa wa mwanzo")],
      ["about", t("About us", "Kuhusu sisi")],
      ["academics", t("Academics", "Taaluma")],
      ["admissions", t("Admissions", "Udahili")],
      ["apply", t("Apply online", "Omba nafasi")],
      ["contact", t("Contact", "Mawasiliano")],
    ]),
    false,
    false,
  ),
  s(
    "school",
    "site.branding",
    "branding",
    t("Logo and banner", "Nembo na bango"),
    t(
      "The school's logo in the header and footer, and the photo behind inner page headings.",
      "Nembo ya shule juu na chini ya ukurasa, na picha nyuma ya vichwa vya kurasa.",
    ),
    [
      logo,
      {
        key: "bannerImage",
        label: t("Banner photo for inner pages", "Picha ya bango ya kurasa za ndani"),
        kind: "image",
      },
    ],
    false,
  ),

  // The main JUVIKI Schools site
  s(
    "group",
    "group.hero",
    "home",
    t("Top of the page", "Juu ya ukurasa"),
    t("The big heading and introduction.", "Kichwa kikubwa na utangulizi."),
    [
      {
        key: "hero",
        label: t("Top of the page", "Juu ya ukurasa"),
        kind: "group",
        fields: [
          { key: "eyebrow", label: t("Small heading", "Kichwa kidogo"), kind: "text" },
          {
            key: "titleStart",
            label: t("Heading, first part", "Kichwa, sehemu ya kwanza"),
            kind: "text",
          },
          {
            key: "titleHighlight",
            label: t("Heading, highlighted part", "Kichwa, sehemu iliyoangaziwa"),
            kind: "text",
          },
          { key: "lead", label: t("Introduction", "Utangulizi"), kind: "longtext", max: 600 },
          {
            key: "watermark",
            label: t("Large faint word behind", "Neno kubwa hafifu nyuma"),
            kind: "plain",
            max: 20,
          },
        ],
      },
    ],
  ),
  s(
    "group",
    "group.facts",
    "home",
    t("Numbers", "Takwimu"),
    t("Schools, pupils, staff and years.", "Shule, wanafunzi, wafanyakazi na miaka."),
    [numbersList("facts")],
  ),
  s(
    "group",
    "group.features",
    "home",
    t("Why JUVIKI", "Kwa nini JUVIKI"),
    t("The reasons families choose JUVIKI.", "Sababu familia huchagua JUVIKI."),
    [headingGroup("featuresHeading", true), featureList("features")],
  ),
  s(
    "group",
    "group.schools",
    "home",
    t("Our schools", "Shule zetu"),
    t(
      "The cards linking to each school's site.",
      "Kadi zinazoelekeza kwenye tovuti ya kila shule.",
    ),
    [headingGroup("schoolsHeading", true)],
  ),
  s(
    "group",
    "group.about",
    "home",
    t("About JUVIKI", "Kuhusu JUVIKI"),
    t("The group's story, highlights and photo.", "Historia, mambo muhimu na picha."),
    [
      {
        key: "about",
        label: t("About", "Kuhusu"),
        kind: "group",
        fields: [
          ...heading(),
          { key: "body", label: t("Text", "Maandishi"), kind: "longtext", max: 2000 },
          {
            key: "highlights",
            label: t("Highlights", "Mambo muhimu"),
            kind: "list",
            itemTitle: "label",
            max: 8,
            item: [
              { key: "icon", label: t("Icon", "Alama"), kind: "icon" },
              { key: "label", label: t("Text", "Maandishi"), kind: "text" },
            ],
          },
          { key: "photo", label: t("Photo", "Picha"), kind: "photo" },
        ],
      },
    ],
  ),
  s(
    "group",
    "group.promise",
    "home",
    t("Our promise", "Ahadi yetu"),
    t("Tall photos with captions.", "Picha ndefu zenye maelezo."),
    [promiseGroup],
  ),
  s(
    "group",
    "group.director",
    "home",
    t("Director's message", "Ujumbe wa mkurugenzi"),
    t(
      "Photo, name, phone and message from the director.",
      "Picha, jina, simu na ujumbe wa mkurugenzi.",
    ),
    [
      {
        key: "directorHeading",
        label: t("Section heading", "Kichwa cha sehemu"),
        kind: "group",
        fields: [{ key: "eyebrow", label: t("Small heading", "Kichwa kidogo"), kind: "text" }],
      },
      {
        key: "director",
        label: t("Director", "Mkurugenzi"),
        kind: "group",
        fields: [
          { key: "photo", label: t("Photo", "Picha"), kind: "photo" },
          { key: "name", label: t("Name", "Jina"), kind: "text" },
          { key: "role", label: t("Role", "Cheo"), kind: "text" },
          { key: "phone", label: t("Phone", "Simu"), kind: "plain", format: "phone" },
          { key: "message", label: t("Message", "Ujumbe"), kind: "longtext", max: 3000 },
          { key: "signOff", label: t("Sign-off", "Hitimisho"), kind: "text", optional: true },
        ],
      },
    ],
  ),
  s(
    "group",
    "group.testimonials",
    "home",
    t("Parents' words", "Maneno ya wazazi"),
    t("Rotating quotes from parents.", "Nukuu za wazazi."),
    [
      headingGroup("testimonialsHeading"),
      {
        key: "testimonials",
        label: t("Quotes", "Nukuu"),
        kind: "list",
        itemTitle: "name",
        max: 12,
        item: [
          { key: "quote", label: t("Quote", "Nukuu"), kind: "longtext", max: 600 },
          { key: "name", label: t("Who said it", "Aliyesema"), kind: "text" },
          { key: "school", label: t("School", "Shule"), kind: "school" },
        ],
      },
    ],
  ),
  s(
    "group",
    "group.contact",
    "contact",
    t("Contact section and hours", "Mawasiliano na saa"),
    t(
      "The contact band at the bottom, and opening hours in the header and footer.",
      "Sehemu ya mawasiliano chini, na saa za kazi.",
    ),
    [
      headingGroup("contactHeading", true),
      { key: "hours", label: t("Opening hours", "Saa za kazi"), kind: "text" },
    ],
  ),
  s(
    "group",
    "group.menu",
    "menus",
    t("Main menu", "Menyu kuu"),
    t("The links and the button at the top of the page.", "Viungo na kitufe juu ya ukurasa."),
    mainMenu("group"),
    false,
  ),
  s(
    "group",
    "group.footer_links",
    "menus",
    t("Footer links", "Viungo vya chini"),
    t("The list of links at the bottom of the page.", "Orodha ya viungo chini ya ukurasa."),
    footerLinks("group"),
    false,
  ),
  s(
    "group",
    "group.titles",
    "menus",
    t("Page title", "Kichwa cha ukurasa"),
    titlesDescription,
    pageTitles([["home", t("Main page", "Ukurasa mkuu")]]),
    false,
    false,
  ),
  s(
    "group",
    "group.branding",
    "branding",
    t("Logo", "Nembo"),
    t(
      "The JUVIKI Schools logo in the header and footer.",
      "Nembo ya JUVIKI Schools juu na chini ya ukurasa.",
    ),
    [logo],
    false,
  ),
];

export const SECTION_KEYS = SITE_SECTIONS.map((d) => d.key);
export const sectionDef = (key: string) => SITE_SECTIONS.find((d) => d.key === key);
export const sectionsFor = (scope: SiteScope) => SITE_SECTIONS.filter((d) => d.scope === scope);

/** Saved state of one section; a missing section is on, with built-in content. */
export interface SiteSectionState {
  enabled: boolean;
  content: JsonValue | null;
}
export type SiteSections = Record<string, SiteSectionState>;

export function isSectionOn(sections: SiteSections | undefined, key: string): boolean {
  return sections?.[key]?.enabled ?? true;
}

/** Checks saved content against the section's fields; returns the clean value or null. */
export function parseSectionContent(
  def: SectionDef,
  content: JsonValue | null | undefined,
  defaults?: object,
) {
  if (!content || def.fields.length === 0) return null;
  const value = defaults ? withDefaults(def.fields, content, defaults as JsonValue) : content;
  const parsed = objectSchema(def.fields).safeParse(value);
  return parsed.success ? parsed.data : null;
}

/*
 * Content saved before a field was added to its section lacks that field. The built-in value
 * fills the gap, so adding an editable heading later never throws away what staff saved.
 */
function withDefaults(fields: Field[], saved: JsonValue, defaults: JsonValue): JsonValue {
  const isObj = (v: JsonValue | undefined): v is { [key: string]: JsonValue } =>
    !!v && typeof v === "object" && !Array.isArray(v);
  if (!isObj(saved) || !isObj(defaults)) return saved;
  const out: { [key: string]: JsonValue } = { ...saved };
  for (const f of fields) {
    const v = saved[f.key];
    const d = defaults[f.key];
    if (v === undefined || v === null) {
      if (d !== undefined) out[f.key] = d;
    } else if (f.kind === "group" && d !== undefined) {
      out[f.key] = withDefaults(f.fields, v, d);
    }
  }
  return out;
}

/**
 * The site's content with every saved section applied. Saved content that no longer fits its
 * section (after a change to the fields) is ignored, so the built-in version shows.
 */
export function applySections<T extends object>(
  defaults: T,
  sections: SiteSections,
  scope: SiteScope,
): T {
  const out: Record<string, unknown> = { ...(defaults as Record<string, unknown>) };
  for (const def of sectionsFor(scope)) {
    const saved = sections[def.key];
    if (!saved?.content) continue;
    const content = parseSectionContent(def, upgradeLegacy(def.key, saved.content), defaults);
    if (!content) continue;
    for (const f of def.fields) out[f.key] = content[f.key];
  }
  return out as T;
}

/** The section's current content (saved, or built-in) for the portal's form. */
export function currentSectionContent(def: SectionDef, defaults: object, sections: SiteSections) {
  const saved = parseSectionContent(
    def,
    upgradeLegacy(def.key, sections[def.key]?.content ?? null),
    defaults,
  );
  if (saved) return saved;
  return fillMissing(def.fields, defaults as { [key: string]: JsonValue });
}

/** An unfinished draft for the portal's form, with what was added to the section since filled in. */
export const draftSectionContent = (def: SectionDef, defaults: object, draft: JsonValue) =>
  fillMissing(def.fields, withDefaults(def.fields, draft, defaults as JsonValue));

/** The school with the phone number its saved Contact section gives, if it has one. */
export function withContactPhone<T extends SchoolInfo>(
  school: T,
  contactSection: JsonValue | null | undefined,
): T {
  const saved = z
    .object({ contact: z.object({ phone: z.string().trim().min(1) }) })
    .safeParse(contactSection);
  return saved.success ? { ...school, phone: saved.data.contact.phone } : school;
}

/*
 * The first portal release saved the welcome, numbers and contact details in a flat shape.
 * Those rows are read in the new shape here, so nothing saved then is lost.
 */
function upgradeLegacy(key: string, content: JsonValue | null): JsonValue | null {
  if (!content || typeof content !== "object" || Array.isArray(content)) return content;
  const c = content as Record<string, JsonValue>;
  const str = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : "");
  if (key === "home.welcome" && "message_en" in c) {
    const split = (x: string) =>
      x
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
    const en = split(str("message_en"));
    const sw = split(str("message_sw"));
    return {
      welcome: {
        photo: {
          kind: "mock",
          icon: "users",
          tone: "primary",
          alt: { en: "Photo of the head teacher", sw: "Picha ya mwalimu mkuu" },
        },
        name: str("name"),
        role: { en: str("role_en"), sw: str("role_sw") },
        paragraphs: en.map((p, i) => ({ en: p, sw: sw[i] ?? p })),
        signOff: { en: str("sign_off_en"), sw: str("sign_off_sw") },
      },
    };
  }
  if (key === "home.stats" && "pupils" in c) {
    const n = (k: string) => (typeof c[k] === "number" ? (c[k] as number) : 0);
    return {
      stats: [
        {
          value: n("pupils"),
          suffix: "+",
          label: { en: "Happy pupils", sw: "Wanafunzi wenye furaha" },
        },
        {
          value: n("teachers"),
          suffix: "",
          label: { en: "Qualified teachers", sw: "Walimu wenye sifa" },
        },
        {
          value: n("years"),
          suffix: "",
          label: { en: "Years of teaching", sw: "Miaka ya kufundisha" },
        },
        {
          value: n("pass_rate"),
          suffix: "%",
          label: { en: "Standard VII pass rate", sw: "Ufaulu wa Darasa la Saba" },
        },
      ],
    };
  }
  if (key === "site.contact" && "address_en" in c) {
    return {
      contact: {
        email: str("email"),
        address: { en: str("address_en"), sw: str("address_sw") },
        hours: { en: str("hours_en"), sw: str("hours_sw") },
        social: {
          facebook: str("facebook"),
          instagram: str("instagram"),
          youtube: str("youtube"),
          whatsapp: str("whatsapp"),
        },
      },
    };
  }
  return content;
}
