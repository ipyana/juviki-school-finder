/*
 * Editable content for each school's public site: hero slides, welcome message, stats,
 * programmes, events, gallery, testimonials and contact details.
 *
 * MOCKUP CONTENT: everything here is realistic placeholder text until the real school
 * information is ready. The shapes below are plain serialisable data (strings, numbers,
 * `Text` pairs and icon keys) so a CMS can later return the same objects instead.
 */
import heroImg from "@/assets/hero-juviki.jpg";
import makambakoImg from "@/assets/school-makambako.jpg";
import riversideImg from "@/assets/school-riverside.jpg";
import { sectionContent, type SiteSections } from "@juviki/core/site-sections";

import type { Text } from "@/lib/i18n";
import type { School, SchoolSlug } from "@/lib/schools";

/** Icon names a CMS can store; mapped to real icons in `src/components/site/icons.ts`. */
export type IconKey =
  | "book"
  | "heart"
  | "shield"
  | "sprout"
  | "users"
  | "music"
  | "trophy"
  | "bus"
  | "utensils"
  | "palette"
  | "flask"
  | "globe";

/** Where a picture comes from: a bundled photo by key, or a styled stand-in until real photos arrive. */
export type ContentPhoto =
  | { kind: "photo"; key: "hero" | "riverside" | "makambako"; alt: Text }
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

export interface SchoolSiteContent {
  contact: {
    email: string;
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
}

const PER_SCHOOL: Record<
  SchoolSlug,
  {
    email: string;
    address: Text;
    head: string;
    founded: number;
    pupils: number;
    teachers: number;
    whatsapp: string;
  }
> = {
  riverside: {
    email: "info@riverside.juviki.ac.tz",
    address: {
      en: "Off Uyole Road, near the river, Mbeya City",
      sw: "Karibu na Barabara ya Uyole, kando ya mto, Jiji la Mbeya",
    },
    head: "Mwl. Grace Mwakyusa",
    founded: 2012,
    pupils: 420,
    teachers: 24,
    whatsapp: "255765408208",
  },
  juviki: {
    email: "info@makambako.juviki.ac.tz",
    address: {
      en: "Along the Njombe Road, Makambako Town",
      sw: "Barabara ya Njombe, Mji wa Makambako",
    },
    head: "Mwl. Daniel Kihwele",
    founded: 2015,
    pupils: 360,
    teachers: 20,
    whatsapp: "255655408208",
  },
};

export function getSchoolSiteContent(school: School): SchoolSiteContent {
  const s = PER_SCHOOL[school.slug];
  const years = new Date().getFullYear() - s.founded;
  return {
    contact: {
      email: s.email,
      address: s.address,
      hours: {
        en: "Mon to Fri, 7:30 am to 4:30 pm",
        sw: "Jumatatu hadi Ijumaa, saa 1:30 asubuhi hadi saa 10:30 jioni",
      },
      social: {
        facebook: "#",
        instagram: "#",
        youtube: "",
        whatsapp: `https://wa.me/${s.whatsapp}`,
      },
    },
    heroSlides: [
      {
        image: school.image,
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
            key: "makambako",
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
            key: school.slug === "riverside" ? "riverside" : "hero",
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
      { image: school.image, caption: { en: "Our school grounds", sw: "Mazingira ya shule yetu" } },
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
  };
}

/**
 * Applies the wording staff saved in the portal (Website › Pages and sections) over the built-in
 * content. Anything not saved, or saved in an old shape, keeps the built-in version.
 */
export function applySiteSections(
  site: SchoolSiteContent,
  sections: SiteSections,
): SchoolSiteContent {
  const welcome = sectionContent(sections, "home.welcome", "welcome");
  const stats = sectionContent(sections, "home.stats", "stats");
  const contact = sectionContent(sections, "site.contact", "contact");
  const paragraphs = (en: string, sw: string): Text[] => {
    const split = (t: string) =>
      t
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);
    const e = split(en);
    const s = split(sw);
    return e.map((p, i) => ({ en: p, sw: s[i] ?? p }));
  };
  return {
    ...site,
    welcome: welcome
      ? {
          ...site.welcome,
          name: welcome.name,
          role: { en: welcome.role_en, sw: welcome.role_sw },
          paragraphs: paragraphs(welcome.message_en, welcome.message_sw),
          signOff: { en: welcome.sign_off_en, sw: welcome.sign_off_sw },
        }
      : site.welcome,
    stats: stats
      ? site.stats.map((stat, i) => ({
          ...stat,
          value: [stats.pupils, stats.teachers, stats.years, stats.pass_rate][i] ?? stat.value,
        }))
      : site.stats,
    contact: contact
      ? {
          email: contact.email,
          address: { en: contact.address_en, sw: contact.address_sw },
          hours: { en: contact.hours_en, sw: contact.hours_sw },
          social: {
            facebook: contact.facebook,
            instagram: contact.instagram,
            youtube: contact.youtube,
            whatsapp: contact.whatsapp,
          },
        }
      : site.contact,
  };
}
