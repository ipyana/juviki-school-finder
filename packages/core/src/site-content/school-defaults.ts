/*
 * Editable content for each school's public site: hero slides, welcome message, stats,
 * programmes, events, gallery, testimonials and contact details.
 *
 * MOCKUP CONTENT: everything here is realistic placeholder text until the real school
 * information is ready. The shapes below are plain serialisable data (strings, numbers,
 * `Text` pairs, icon keys and picture addresses). Staff change any of it from the portal
 * (Website › Pages and sections); this is what shows until they do.
 */
import type { SchoolInfo } from "../schools";
import type { IconKey, Text } from "./fields";

export type { IconKey, Text };

/** Built-in pictures shipped with the website; uploaded pictures are "/media/..." addresses. */
const heroImg = "builtin:hero";
const makambakoImg = "builtin:makambako";
const riversideImg = "builtin:riverside";

/** Where a picture comes from: a bundled photo by key, or a styled stand-in until real photos arrive. */
export type ContentPhoto =
  | { kind: "photo"; src: string; alt: Text }
  | { kind: "mock"; icon: IconKey; tone: "primary" | "sun"; alt: Text };

export interface HeroSlide {
  image: string;
  eyebrow: Text;
  title: Text;
  body: Text;
}

export interface Stat {
  value: number;
  suffix?: string;
  label: Text;
}

export interface Programme {
  title: Text;
  ages: Text;
  body: Text;
  image: string;
}

export interface Feature {
  icon: IconKey;
  title: Text;
  body: Text;
}

export interface SchoolEvent {
  /** ISO date, e.g. "2027-01-13". */
  date: string;
  title: Text;
  time: Text;
  place: Text;
}

export interface NewsItem {
  date: string;
  title: Text;
  body: Text;
  image: string;
}

export interface GalleryPhoto {
  image: string;
  caption: Text;
}

export interface Testimonial {
  name: string;
  relation: Text;
  quote: Text;
}

/** An entry in a menu. `link` is a code from links.ts, or "" when it only opens its children. */
export interface MenuLink {
  label: Text;
  link: string;
}
export type MenuItem = MenuLink & { children: MenuLink[] };

/** A page's title in the browser tab and its description; an empty `sw` means the English. */
export interface PageTitle {
  title: Text;
  description: Text;
}

/** The editable menus, the same on the school sites and the main site. */
export interface SiteMenus {
  menu: MenuItem[];
  menuButton: MenuLink;
  footerLinksHeading: Text;
  footerLinks: MenuLink[];
}

export type SchoolPageKey = "home" | "about" | "academics" | "admissions" | "apply" | "contact";

export interface SchoolSiteContent extends SiteMenus {
  contact: {
    email: string;
    /** Pages show `school.phone`, which is this one (`withContactPhone`). */
    phone: string;
    address: Text;
    hours: Text;
    /** Leave a link empty to hide that icon. */
    social: { facebook: string; instagram: string; youtube: string; whatsapp: string };
  };
  heroSlides: HeroSlide[];
  welcome: {
    name: string;
    role: Text;
    paragraphs: Text[];
    signOff: Text;
    /** Stand-in until the head teacher's real photo is supplied. */
    photo: ContentPhoto;
  };
  /** Tall pill-shaped photos with captions, as on the main JUVIKI page. */
  promise: { eyebrow: Text; title: Text; items: { caption: Text; photo: ContentPhoto }[] };
  stats: Stat[];
  programmes: Programme[];
  features: Feature[];
  events: SchoolEvent[];
  /** Shown only while the CMS has no published news for this school. */
  sampleNews: NewsItem[];
  gallery: GalleryPhoto[];
  testimonials: Testimonial[];
  /** Photo used behind the banner on inner pages. */
  bannerImage: string;
  /** The school's uploaded logo (empty: the built-in crest). */
  branding: { logo: string };
  /** Headings above the home page sections. */
  welcomeHeading: Heading;
  programmesHeading: Heading;
  featuresHeading: Heading;
  newsHeading: Heading & { eventsTitle: Text };
  galleryHeading: Heading;
  testimonialsHeading: Heading;
  /** The four cards under the hero; each keeps its own link. */
  quickLinks: Record<"admissions" | "academics" | "apply" | "visit", { title: Text; body: Text }>;
  cta: { eyebrow: Text; title: Text; body: Text; applyLabel: Text; visitLabel: Text };
  aboutIntro: Heading & { lead: Text };
  story: Heading;
  missionVision: Record<"mission" | "vision", { title: Text; body: Text }>;
  values: Heading & { items: { icon: IconKey; text: Text }[] };
  teamHeading: Heading;
  academicsIntro: Heading & { lead: Text };
  curriculum: Heading & { stages: { title: Text; classes: Text; items: { text: Text }[] }[] };
  routine: Heading & { day: { time: string; text: Text }[] };
  beyond: Heading & { items: { icon: IconKey; text: Text }[] };
  applyIntro: Heading & { lead: Text };
  contactIntro: Heading & { lead: Text };
  pageTitles: Record<SchoolPageKey, PageTitle>;
}

export interface Heading {
  eyebrow: Text;
  title: Text;
  lead?: Text;
}

const SCHOOL_MENU: MenuLink[] = [
  { label: { en: "Home", sw: "Nyumbani" }, link: "site:home" },
  { label: { en: "About us", sw: "Kuhusu sisi" }, link: "site:about" },
  { label: { en: "Academics", sw: "Taaluma" }, link: "site:academics" },
  { label: { en: "Admissions", sw: "Udahili" }, link: "site:admissions" },
  { label: { en: "Contact", sw: "Mawasiliano" }, link: "site:contact" },
];
const APPLY_LINK: MenuLink = {
  label: { en: "Apply online", sw: "Omba nafasi" },
  link: "site:apply",
};

/** A built-in title: in English only, as the browser tab has always shown it. */
export const pageTitle = (title: string, description: string): PageTitle => ({
  title: { en: title, sw: "" },
  description: { en: description, sw: "" },
});

/** Made-up facts for the first two schools' placeholder text. */
interface SampleFacts {
  head: string;
  founded: number;
  pupils: number;
  teachers: number;
}
const SAMPLE_FACTS: Record<string, SampleFacts> = {
  riverside: { head: "Mwl. Grace Mwakyusa", founded: 2012, pupils: 420, teachers: 24 },
  juviki: { head: "Mwl. Daniel Kihwele", founded: 2015, pupils: 360, teachers: 20 },
};

/** What a school's site shows until staff change it in the portal. */
export function getSchoolDefaults(school: SchoolInfo): SchoolSiteContent {
  const facts = SAMPLE_FACTS[school.slug];
  return facts ? sampleContent(school, facts) : startingContent(school);
}

/**
 * A new school's site. It must not claim anything nobody has checked, so there are no figures,
 * names, quotes, news or dates: those parts stay off the page until staff fill them in.
 */
function startingContent(school: SchoolInfo): SchoolSiteContent {
  const general = sampleContent(school, { head: "", founded: 0, pupils: 0, teachers: 0 });
  return {
    ...general,
    heroSlides: [
      general.heroSlides[0]!,
      {
        image: school.imageRef === heroImg ? makambakoImg : heroImg,
        eyebrow: { en: "JUVIKI Schools", sw: "JUVIKI Schools" },
        title: { en: "A strong start for every child", sw: "Mwanzo imara kwa kila mtoto" },
        body: {
          en: "Come and visit us, or send your question and the school office will call you back.",
          sw: "Karibu ututembelee, au tuma swali lako na ofisi ya shule itakupigia.",
        },
      },
    ],
    welcome: {
      ...general.welcome,
      name: school.name,
      role: { en: "School office", sw: "Ofisi ya shule" },
      paragraphs: [
        {
          en: `Thank you for visiting ${school.name}. We are part of JUVIKI Schools and we welcome families from ${school.town} and nearby.`,
          sw: `Asante kwa kutembelea ${school.name}. Sisi ni sehemu ya JUVIKI Schools na tunakaribisha familia za ${school.town} na maeneo ya jirani.`,
        },
        general.welcome.paragraphs.at(-1)!,
      ],
      photo: {
        kind: "mock",
        icon: "users",
        tone: "primary",
        alt: { en: "Welcome to our school", sw: "Karibu shuleni kwetu" },
      },
    },
    promise: {
      ...general.promise,
      items: general.promise.items.map((item, i) =>
        i < 3
          ? item
          : {
              caption: { en: "Good character", sw: "Maadili mema" },
              photo: {
                kind: "mock",
                icon: "sprout",
                tone: "primary",
                alt: { en: "Growing in character", sw: "Kukua kimaadili" },
              },
            },
      ),
    },
    stats: [],
    programmes: general.programmes.map((p) =>
      p.image === riversideImg ? { ...p, image: heroImg } : p,
    ),
    features: [
      {
        icon: "book",
        title: { en: "Strong foundations", sw: "Misingi imara" },
        body: {
          en: "Reading, writing and numbers taught patiently, step by step.",
          sw: "Kusoma, kuandika na kuhesabu hufundishwa kwa subira, hatua kwa hatua.",
        },
      },
      {
        icon: "heart",
        title: { en: "Caring teachers", sw: "Walimu wanaojali" },
        body: {
          en: "Teachers who know each child and work closely with parents.",
          sw: "Walimu wanaomfahamu kila mtoto na kushirikiana kwa karibu na wazazi.",
        },
      },
      {
        icon: "sprout",
        title: { en: "Good character", sw: "Maadili mema" },
        body: {
          en: "Respect, honesty and hard work are part of every school day.",
          sw: "Heshima, uaminifu na bidii ni sehemu ya kila siku ya shule.",
        },
      },
    ],
    events: [],
    sampleNews: [],
    gallery: [],
    testimonials: [],
    cta: {
      ...general.cta,
      eyebrow: { en: "Admissions", sw: "Udahili" },
      title: { en: `Join ${school.shortName}`, sw: `Jiunge na ${school.shortName}` },
    },
    aboutIntro: {
      ...general.aboutIntro,
      lead: {
        en: `${school.name} is part of JUVIKI Schools, a family of pre-primary and primary schools in Tanzania.`,
        sw: `${school.name} ni sehemu ya JUVIKI Schools, familia ya shule za awali na msingi nchini Tanzania.`,
      },
    },
    routine: { ...general.routine, day: [] },
    beyond: { ...general.beyond, items: [] },
  };
}

function sampleContent(school: SchoolInfo, s: SampleFacts): SchoolSiteContent {
  const years = new Date().getFullYear() - s.founded;
  return {
    contact: {
      email: school.email,
      phone: school.phone,
      address: school.address,
      hours: {
        en: "Mon to Fri, 7:30 am to 4:30 pm",
        sw: "Jumatatu hadi Ijumaa, saa 1:30 asubuhi hadi saa 10:30 jioni",
      },
      social: {
        facebook: "",
        instagram: "",
        youtube: "",
        whatsapp: `https://wa.me/${school.phone.replace(/\D/g, "")}`,
      },
    },
    heroSlides: [
      {
        image: school.imageRef,
        eyebrow: { en: `Welcome to ${school.shortName}`, sw: `Karibu ${school.shortName}` },
        title: school.tagline,
        body: school.intro,
      },
      {
        image: heroImg,
        eyebrow: { en: "Admissions open for 2027", sw: "Udahili wa 2027 uko wazi" },
        title: {
          en: "A strong start for every child",
          sw: "Mwanzo imara kwa kila mtoto",
        },
        body: {
          en: "Places are available from Baby Class to Standard VII. Apply online in a few minutes and we will call you back.",
          sw: "Nafasi zipo kuanzia Baby Class hadi Darasa la Saba. Omba mtandaoni kwa dakika chache nasi tutakupigia.",
        },
      },
      {
        image: school.slug === "riverside" ? makambakoImg : riversideImg,
        eyebrow: { en: "Learning with purpose", sw: "Kujifunza kwa malengo" },
        title: {
          en: "Small classes. Caring teachers. Great results.",
          sw: "Madarasa madogo. Walimu wanaojali. Matokeo mazuri.",
        },
        body: {
          en: "We follow the national curriculum and add plenty of reading, practice and personal attention.",
          sw: "Tunafuata mtaala wa taifa na kuongeza usomaji mwingi, mazoezi na uangalizi wa karibu.",
        },
      },
    ],
    welcome: {
      name: s.head,
      role: { en: "Head Teacher", sw: "Mwalimu Mkuu" },
      paragraphs: [
        {
          en: `Thank you for visiting ${school.name}. Since ${s.founded} we have helped ${school.town} families give their children a joyful, disciplined start to learning.`,
          sw: `Asante kwa kutembelea ${school.name}. Tangu ${s.founded} tumezisaidia familia za ${school.town} kuwapa watoto wao mwanzo wa furaha na nidhamu katika kujifunza.`,
        },
        {
          en: "Our teachers know every child by name. We work closely with parents so that each pupil reads well, counts confidently and grows in good character.",
          sw: "Walimu wetu wanamfahamu kila mtoto kwa jina. Tunashirikiana kwa karibu na wazazi ili kila mwanafunzi asome vizuri, ahesabu kwa kujiamini na akue kimaadili.",
        },
        {
          en: "You are always welcome to visit us, meet our teachers and see our classrooms for yourself.",
          sw: "Mnakaribishwa wakati wowote kututembelea, kukutana na walimu wetu na kujionea madarasa yetu.",
        },
      ],
      signOff: { en: "With warm regards", sw: "Kwa salamu za upendo" },
      photo: {
        kind: "mock",
        icon: "users",
        tone: "primary",
        alt: { en: "Photo of the head teacher", sw: "Picha ya mwalimu mkuu" },
      },
    },
    promise: {
      eyebrow: { en: "Our promise", sw: "Ahadi yetu" },
      title: {
        en: `Every day at ${school.shortName}`,
        sw: `Kila siku ${school.shortName}`,
      },
      items: [
        {
          caption: { en: "Curious minds", sw: "Akili za udadisi" },
          photo: {
            kind: "mock",
            icon: "flask",
            tone: "primary",
            alt: { en: "Science and discovery", sw: "Sayansi na ugunduzi" },
          },
        },
        {
          caption: { en: "Caring classrooms", sw: "Madarasa yenye upendo" },
          photo: {
            kind: "photo",
            src: "builtin:makambako",
            alt: { en: "A bright classroom", sw: "Darasa angavu" },
          },
        },
        {
          caption: { en: "Learning through play", sw: "Kujifunza kwa michezo" },
          photo: {
            kind: "mock",
            icon: "palette",
            tone: "sun",
            alt: { en: "Art and play", sw: "Sanaa na michezo" },
          },
        },
        {
          caption: { en: "Safe, green grounds", sw: "Mazingira salama ya kijani" },
          photo: {
            kind: "photo",
            // Makambako's own photo is the classroom already shown above, so it uses the grounds shot.
            src: school.slug === "riverside" ? "builtin:riverside" : "builtin:hero",
            alt: { en: `${school.name} grounds`, sw: `Mazingira ya ${school.name}` },
          },
        },
      ],
    },
    stats: [
      { value: s.pupils, suffix: "+", label: { en: "Happy pupils", sw: "Wanafunzi wenye furaha" } },
      { value: s.teachers, label: { en: "Qualified teachers", sw: "Walimu wenye sifa" } },
      { value: years, label: { en: "Years of teaching", sw: "Miaka ya kufundisha" } },
      {
        value: 98,
        suffix: "%",
        label: { en: "Standard VII pass rate", sw: "Ufaulu wa Darasa la Saba" },
      },
    ],
    programmes: [
      {
        title: { en: "Pre-primary", sw: "Elimu ya awali" },
        ages: {
          en: "Ages 3 to 5 · Baby, Middle, Pre-Unit",
          sw: "Miaka 3 hadi 5 · Baby, Middle, Pre-Unit",
        },
        body: {
          en: "Learning through play, songs and stories, with first letters, numbers and good habits.",
          sw: "Kujifunza kupitia michezo, nyimbo na hadithi, pamoja na herufi, namba na tabia njema.",
        },
        image: heroImg,
      },
      {
        title: { en: "Lower primary", sw: "Msingi wa chini" },
        ages: { en: "Standard I to IV", sw: "Darasa la Kwanza hadi la Nne" },
        body: {
          en: "Strong reading, writing and maths in Kiswahili and English, with plenty of practice.",
          sw: "Kusoma, kuandika na hisabati imara kwa Kiswahili na Kiingereza, kwa mazoezi mengi.",
        },
        image: makambakoImg,
      },
      {
        title: { en: "Upper primary", sw: "Msingi wa juu" },
        ages: { en: "Standard V to VII", sw: "Darasa la Tano hadi la Saba" },
        body: {
          en: "Science, social studies and careful exam preparation for a confident move to secondary.",
          sw: "Sayansi, maarifa ya jamii na maandalizi makini ya mitihani kwa kuingia sekondari kwa kujiamini.",
        },
        image: riversideImg,
      },
    ],
    features: [
      {
        icon: "users",
        title: { en: "Small classes", sw: "Madarasa madogo" },
        body: {
          en: "Every child gets attention and is known by name.",
          sw: "Kila mtoto anapata uangalizi na anajulikana kwa jina.",
        },
      },
      {
        icon: "book",
        title: { en: "Strong foundations", sw: "Misingi imara" },
        body: {
          en: "Reading, writing and numbers taught patiently, step by step.",
          sw: "Kusoma, kuandika na kuhesabu hufundishwa kwa subira, hatua kwa hatua.",
        },
      },
      {
        icon: "shield",
        title: { en: "Safe and secure", sw: "Salama na ulinzi" },
        body: {
          en: "A fenced, clean campus with staff on duty all day.",
          sw: "Eneo lenye uzio na safi, na wafanyakazi zamu siku nzima.",
        },
      },
      {
        icon: "utensils",
        title: { en: "Healthy meals", sw: "Chakula bora" },
        body: {
          en: "A warm, balanced lunch is served every school day.",
          sw: "Chakula cha mchana chenye lishe hutolewa kila siku ya shule.",
        },
      },
      {
        icon: "bus",
        title: { en: "School transport", sw: "Usafiri wa shule" },
        body: {
          en: `Safe morning and evening routes around ${school.town}.`,
          sw: `Usafiri salama asubuhi na jioni ndani ya ${school.town}.`,
        },
      },
      {
        icon: "music",
        title: { en: "Clubs and sports", sw: "Klabu na michezo" },
        body: {
          en: "Football, netball, choir, art and subject clubs.",
          sw: "Mpira wa miguu, netiboli, kwaya, sanaa na klabu za masomo.",
        },
      },
    ],
    events: [
      {
        date: "2027-01-13",
        title: {
          en: "First day of the 2027 school year",
          sw: "Siku ya kwanza ya mwaka wa masomo 2027",
        },
        time: { en: "7:30 am", sw: "Saa 1:30 asubuhi" },
        place: { en: "Main assembly ground", sw: "Uwanja wa mkusanyiko" },
      },
      {
        date: "2027-01-23",
        title: { en: "Parents' open day", sw: "Siku ya wazazi" },
        time: { en: "9:00 am to 1:00 pm", sw: "Saa 3:00 asubuhi hadi saa 7:00 mchana" },
        place: { en: "All classrooms", sw: "Madarasa yote" },
      },
      {
        date: "2027-02-19",
        title: { en: "Inter-house sports day", sw: "Siku ya michezo ya nyumba" },
        time: { en: "8:00 am", sw: "Saa 2:00 asubuhi" },
        place: { en: "School field", sw: "Uwanja wa shule" },
      },
    ],
    sampleNews: [
      {
        date: "2026-11-28",
        title: {
          en: "Standard VII results: a proud year",
          sw: "Matokeo ya Darasa la Saba: mwaka wa fahari",
        },
        body: {
          en: "Our Standard VII class did very well in the national exams. Congratulations to pupils, parents and teachers.",
          sw: "Darasa letu la Saba limefanya vizuri sana katika mitihani ya taifa. Hongera wanafunzi, wazazi na walimu.",
        },
        image: heroImg,
      },
      {
        date: "2026-11-14",
        title: { en: "New library books arrive", sw: "Vitabu vipya vya maktaba vimewasili" },
        body: {
          en: "Over 300 new storybooks in Kiswahili and English are now on our shelves for every class.",
          sw: "Zaidi ya vitabu 300 vipya vya hadithi kwa Kiswahili na Kiingereza sasa viko kwenye rafu kwa kila darasa.",
        },
        image: makambakoImg,
      },
      {
        date: "2026-10-30",
        title: { en: "Pre-primary graduation day", sw: "Mahafali ya elimu ya awali" },
        body: {
          en: "Our Pre-Unit children sang, recited and received their certificates in front of proud families.",
          sw: "Watoto wetu wa Pre-Unit waliimba, walighani na kupokea vyeti mbele ya familia zenye fahari.",
        },
        image: riversideImg,
      },
    ],
    gallery: [
      {
        image: school.imageRef,
        caption: { en: "Our school grounds", sw: "Mazingira ya shule yetu" },
      },
      { image: makambakoImg, caption: { en: "A ready classroom", sw: "Darasa lililo tayari" } },
      { image: heroImg, caption: { en: "Morning assembly", sw: "Mkusanyiko wa asubuhi" } },
      {
        image: riversideImg,
        caption: { en: "Green, calm surroundings", sw: "Mazingira ya kijani na tulivu" },
      },
      { image: makambakoImg, caption: { en: "Reading corner", sw: "Kona ya kusoma" } },
      {
        image: heroImg,
        caption: { en: "Flag and school buildings", sw: "Bendera na majengo ya shule" },
      },
    ],
    testimonials: [
      {
        name: "Mama Neema",
        relation: { en: "Parent, Standard III", sw: "Mzazi, Darasa la Tatu" },
        quote: {
          en: "My daughter now reads to us every evening. The teachers call us and really care about her progress.",
          sw: "Binti yangu sasa anatusomea kila jioni. Walimu hutupigia simu na wanajali sana maendeleo yake.",
        },
      },
      {
        name: "Baba Joseph",
        relation: { en: "Parent, Pre-Unit", sw: "Mzazi, Pre-Unit" },
        quote: {
          en: "Joseph cried on his first day. Now he wakes up early because he wants to go to school.",
          sw: "Joseph alilia siku yake ya kwanza. Sasa anaamka mapema kwa sababu anataka kwenda shule.",
        },
      },
      {
        name: "Mama Faraja",
        relation: { en: "Parent, Standard VII", sw: "Mzazi, Darasa la Saba" },
        quote: {
          en: "Discipline, good results and a friendly atmosphere. We are very happy we chose this school.",
          sw: "Nidhamu, matokeo mazuri na mazingira ya kirafiki. Tunafuraha sana kuchagua shule hii.",
        },
      },
    ],
    bannerImage: heroImg,
    branding: { logo: "" },
    welcomeHeading: {
      eyebrow: { en: "Welcome message", sw: "Neno la ukaribisho" },
      title: { en: `Welcome to ${school.name}`, sw: `Karibu ${school.name}` },
    },
    programmesHeading: {
      eyebrow: { en: "Our programmes", sw: "Programu zetu" },
      title: { en: "Learning at every stage", sw: "Kujifunza katika kila hatua" },
      lead: {
        en: "From the first day of Baby Class to the Standard VII exams, every stage builds on the last.",
        sw: "Kuanzia siku ya kwanza ya Baby Class hadi mitihani ya Darasa la Saba, kila hatua hujenga juu ya iliyotangulia.",
      },
    },
    featuresHeading: {
      eyebrow: { en: "Why choose us", sw: "Kwa nini sisi" },
      title: {
        en: `Why families choose ${school.shortName}`,
        sw: `Kwa nini familia huchagua ${school.shortName}`,
      },
    },
    newsHeading: {
      eyebrow: { en: "News & events", sw: "Habari na matukio" },
      title: { en: "What's happening at school", sw: "Yanayoendelea shuleni" },
      eventsTitle: { en: "Upcoming events", sw: "Matukio yajayo" },
    },
    galleryHeading: {
      eyebrow: { en: "Gallery", sw: "Picha" },
      title: { en: "Life at our school", sw: "Maisha shuleni kwetu" },
    },
    testimonialsHeading: {
      eyebrow: { en: "Testimonials", sw: "Shuhuda" },
      title: { en: "What parents say", sw: "Wazazi wanasema nini" },
    },
    quickLinks: {
      admissions: {
        title: { en: "Admissions", sw: "Udahili" },
        body: {
          en: "How to join, steps and requirements.",
          sw: "Jinsi ya kujiunga, hatua na mahitaji.",
        },
      },
      academics: {
        title: { en: "Academics", sw: "Taaluma" },
        body: { en: "What children learn at each stage.", sw: "Watoto wanachojifunza kila hatua." },
      },
      apply: {
        title: { en: "Apply online", sw: "Omba mtandaoni" },
        body: { en: "Send an application in minutes.", sw: "Tuma maombi kwa dakika chache." },
      },
      visit: {
        title: { en: "Visit us", sw: "Tutembelee" },
        body: { en: "Find us and book a school visit.", sw: "Tupate na upange kutembelea shule." },
      },
    },
    cta: {
      eyebrow: { en: "Admissions 2027", sw: "Udahili 2027" },
      title: {
        en: "Places are open for the new school year",
        sw: "Nafasi ziko wazi kwa mwaka mpya wa masomo",
      },
      body: {
        en: "Apply online in a few minutes. We will call you back.",
        sw: "Omba mtandaoni kwa dakika chache. Tutakupigia.",
      },
      applyLabel: { en: "Start an application", sw: "Anza maombi" },
      visitLabel: { en: "Book a visit", sw: "Panga kutembelea" },
    },
    aboutIntro: {
      eyebrow: { en: "About us", sw: "Kuhusu sisi" },
      title: {
        en: `A school where ${school.town} children thrive`,
        sw: `Shule ambapo watoto wa ${school.town} hustawi`,
      },
      lead: {
        en: `${school.name} is part of JUVIKI Schools, a family of two pre-primary and primary schools in Mbeya and Makambako.`,
        sw: `${school.name} ni sehemu ya JUVIKI Schools, familia ya shule mbili za awali na msingi zilizopo Mbeya na Makambako.`,
      },
    },
    story: {
      eyebrow: { en: "Our story", sw: "Historia yetu" },
      title: { en: "Growing with our community", sw: "Tunakua pamoja na jamii yetu" },
    },
    missionVision: {
      mission: {
        title: { en: "Our mission", sw: "Dhamira yetu" },
        body: {
          en: "To give every child a strong start in learning and in character, in a safe and loving school.",
          sw: "Kumpa kila mtoto mwanzo imara wa kitaaluma na kimaadili, katika shule salama na yenye upendo.",
        },
      },
      vision: {
        title: { en: "Our vision", sw: "Dira yetu" },
        body: {
          en: "Confident, capable and kind young people who are ready for secondary school and for life.",
          sw: "Vijana wanaojiamini, wenye uwezo na wema, walio tayari kwa sekondari na kwa maisha.",
        },
      },
    },
    values: {
      eyebrow: { en: "Our values", sw: "Maadili yetu" },
      title: { en: "The values we teach", sw: "Maadili tunayofundisha" },
      items: [
        { icon: "users", text: { en: "Respect for every person", sw: "Heshima kwa kila mtu" } },
        {
          icon: "shield",
          text: { en: "Honesty in word and action", sw: "Uaminifu kwa maneno na matendo" },
        },
        { icon: "trophy", text: { en: "Hard work and discipline", sw: "Bidii na nidhamu" } },
        { icon: "heart", text: { en: "Care for one another", sw: "Kujaliana" } },
        { icon: "book", text: { en: "Love of learning", sw: "Kupenda kujifunza" } },
        {
          icon: "sprout",
          text: {
            en: "Cleanliness and care for our environment",
            sw: "Usafi na kutunza mazingira",
          },
        },
      ],
    },
    teamHeading: {
      eyebrow: { en: "Our team", sw: "Timu yetu" },
      title: { en: "The people who teach and care", sw: "Watu wanaofundisha na kujali" },
    },
    academicsIntro: {
      eyebrow: { en: "Academics", sw: "Taaluma" },
      title: {
        en: "From first letters to Standard VII",
        sw: "Kuanzia herufi za kwanza hadi Darasa la Saba",
      },
      lead: {
        en: "We follow the Tanzanian national curriculum and add plenty of reading, practice and personal attention.",
        sw: "Tunafuata mtaala wa taifa wa Tanzania na kuongeza usomaji mwingi, mazoezi na uangalizi wa karibu.",
      },
    },
    curriculum: {
      eyebrow: { en: "Curriculum", sw: "Mtaala" },
      title: { en: "What children learn", sw: "Watoto wanachojifunza" },
      stages: [
        {
          title: { en: "Pre-primary", sw: "Elimu ya awali" },
          classes: {
            en: "Baby Class · Middle Class · Pre-Unit",
            sw: "Baby Class · Middle Class · Pre-Unit",
          },
          items: [
            {
              text: {
                en: "Sounds, letters and first words",
                sw: "Sauti, herufi na maneno ya kwanza",
              },
            },
            { text: { en: "Counting and early number work", sw: "Kuhesabu na namba za awali" } },
            { text: { en: "Songs, stories and drawing", sw: "Nyimbo, hadithi na kuchora" } },
            {
              text: {
                en: "Play, sharing and good habits",
                sw: "Michezo, kushirikiana na tabia njema",
              },
            },
          ],
        },
        {
          title: { en: "Primary", sw: "Elimu ya msingi" },
          classes: { en: "Standard I to VII", sw: "Darasa la Kwanza hadi la Saba" },
          items: [
            { text: { en: "Kiswahili and English", sw: "Kiswahili na Kiingereza" } },
            { text: { en: "Mathematics", sw: "Hisabati" } },
            { text: { en: "Science and Technology", sw: "Sayansi na Teknolojia" } },
            { text: { en: "Social Studies", sw: "Maarifa ya Jamii" } },
            { text: { en: "Civic and Moral Education", sw: "Uraia na Maadili" } },
            { text: { en: "Arts and Sports", sw: "Sanaa na Michezo" } },
          ],
        },
      ],
    },
    routine: {
      eyebrow: { en: "Daily routine", sw: "Ratiba ya kila siku" },
      title: { en: "A typical school day", sw: "Siku ya kawaida shuleni" },
      day: [
        {
          time: "7:30",
          text: { en: "Arrival and morning assembly", sw: "Kuwasili na mkusanyiko wa asubuhi" },
        },
        { time: "8:00", text: { en: "Morning lessons", sw: "Masomo ya asubuhi" } },
        { time: "10:20", text: { en: "Break and porridge", sw: "Mapumziko na uji" } },
        { time: "10:50", text: { en: "Lessons and reading time", sw: "Masomo na muda wa kusoma" } },
        { time: "12:40", text: { en: "Lunch", sw: "Chakula cha mchana" } },
        {
          time: "1:30",
          text: { en: "Afternoon lessons and clubs", sw: "Masomo ya mchana na klabu" },
        },
        {
          time: "3:30",
          text: { en: "Sports, then home time", sw: "Michezo, kisha kurudi nyumbani" },
        },
      ],
    },
    beyond: {
      eyebrow: { en: "Co-curricular", sw: "Shughuli za ziada" },
      title: { en: "Beyond the classroom", sw: "Nje ya darasa" },
      items: [
        { icon: "trophy", text: { en: "Sports and games", sw: "Michezo" } },
        { icon: "music", text: { en: "Music and choir", sw: "Muziki na kwaya" } },
        { icon: "flask", text: { en: "Subject clubs", sw: "Klabu za masomo" } },
        {
          icon: "sprout",
          text: {
            en: "School garden and environment care",
            sw: "Bustani ya shule na utunzaji wa mazingira",
          },
        },
      ],
    },
    applyIntro: {
      eyebrow: { en: "Online application", sw: "Maombi mtandaoni" },
      title: { en: `Apply to ${school.name}`, sw: `Omba nafasi ${school.name}` },
      lead: {
        en: "It takes a few minutes. Once we receive your application, the school office will call you.",
        sw: "Inachukua dakika chache. Tukipokea maombi yako, ofisi ya shule itakupigia.",
      },
    },
    contactIntro: {
      eyebrow: { en: "Contact", sw: "Mawasiliano" },
      title: { en: "We would love to hear from you", sw: "Tungependa kusikia kutoka kwako" },
      lead: {
        en: "Call the school office, or send your question and we will call you back.",
        sw: "Piga simu ofisi ya shule, au tuma swali lako nasi tutakupigia.",
      },
    },
    menu: SCHOOL_MENU.map((item) => ({ ...item, children: [] })),
    menuButton: APPLY_LINK,
    footerLinksHeading: { en: "Quick links", sw: "Viungo vya haraka" },
    footerLinks: [...SCHOOL_MENU, APPLY_LINK],
    pageTitles: {
      home: pageTitle(`${school.name}, ${school.town}`, school.intro.en),
      about: pageTitle(
        `About us | ${school.name}, ${school.town}`,
        "Our story, mission, vision and the values we teach every day.",
      ),
      academics: pageTitle(
        `Academics | ${school.name}, ${school.town}`,
        "What children learn in pre-primary and in Standard I to VII, and life beyond the classroom.",
      ),
      admissions: pageTitle(
        `Admissions | ${school.name}, ${school.town}`,
        "How to enrol your child: the steps, what to prepare, and the online application.",
      ),
      apply: pageTitle(
        `Apply online | ${school.name}, ${school.town}`,
        "Apply for a place for your child with our online application form.",
      ),
      contact: pageTitle(
        `Contact | ${school.name}, ${school.town}`,
        "Send the school office a question and find where we are.",
      ),
    },
  };
}
