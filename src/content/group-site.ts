/*
 * Editable content for the main JUVIKI Schools page (the school chooser at the group's own
 * address). The school sites keep their own content in `school-site.ts`.
 *
 * MOCKUP CONTENT: figures, the director's message, parent quotes and photo captions are
 * placeholders for the presentation, to be replaced with real information before launch.
 * Everything is plain serialisable data (numbers, `Text` pairs and icon keys) so a CMS can
 * later return the same objects instead.
 */
import type { Text } from "@/lib/i18n";
import type { SchoolSlug } from "@/lib/schools";

import type { IconKey } from "./school-site";

/** Where a picture comes from: a bundled photo by key, or a styled stand-in until real photos arrive. */
export type GroupPhoto =
  | { kind: "photo"; key: "hero" | "riverside" | "makambako"; alt: Text }
  | { kind: "mock"; icon: IconKey; tone: "primary" | "sun"; alt: Text };

export interface GroupSiteContent {
  hours: Text;
  hero: { eyebrow: Text; titleStart: Text; titleHighlight: Text; lead: Text; watermark: string };
  facts: { value: number; suffix?: string; label: Text }[];
  features: { icon: IconKey; title: Text; body: Text }[];
  about: {
    eyebrow: Text;
    title: Text;
    body: Text;
    highlights: { icon: IconKey; label: Text }[];
    photo: GroupPhoto;
  };
  promise: { eyebrow: Text; title: Text; items: { caption: Text; photo: GroupPhoto }[] };
  director: { name: Text; role: Text; phone: string; message: Text; signOff: Text };
  testimonials: { quote: Text; name: Text; school: SchoolSlug }[];
}

export const GROUP_SITE: GroupSiteContent = {
  hours: {
    en: "Mon to Fri, 7:30 am to 4:30 pm",
    sw: "Jumatatu hadi Ijumaa, saa 1:30 asubuhi hadi saa 10:30 jioni",
  },
  hero: {
    eyebrow: { en: "Pre-primary and primary · Tanzania", sw: "Awali na msingi · Tanzania" },
    titleStart: { en: "Two schools. One", sw: "Shule mbili. Familia moja" },
    titleHighlight: { en: "caring family.", sw: "yenye upendo." },
    lead: {
      en: "JUVIKI Schools gives children in Mbeya and Makambako a joyful start to learning, from pre-primary through Standard VII, with caring teachers and strong values.",
      sw: "JUVIKI Schools huwapa watoto wa Mbeya na Makambako mwanzo wenye furaha wa kujifunza, kuanzia elimu ya awali hadi Darasa la Saba, wakiwa na walimu wanaojali na maadili imara.",
    },
    watermark: "JUVIKI",
  },
  facts: [
    { value: 2, label: { en: "Schools in two regions", sw: "Shule katika mikoa miwili" } },
    { value: 850, suffix: "+", label: { en: "Happy pupils", sw: "Wanafunzi wenye furaha" } },
    { value: 60, suffix: "+", label: { en: "Teachers and staff", sw: "Walimu na wafanyakazi" } },
    { value: 15, label: { en: "Years of caring education", sw: "Miaka ya elimu yenye upendo" } },
  ],
  features: [
    {
      icon: "book",
      title: { en: "Strong foundations", sw: "Msingi imara" },
      body: {
        en: "Reading, writing and numbers taught patiently, step by step.",
        sw: "Kusoma, kuandika na kuhesabu hufundishwa kwa subira, hatua kwa hatua.",
      },
    },
    {
      icon: "heart",
      title: { en: "Caring teachers", sw: "Walimu wanaojali" },
      body: {
        en: "Qualified teachers who know each child and work closely with parents.",
        sw: "Walimu wenye sifa wanaomfahamu kila mtoto na kushirikiana kwa karibu na wazazi.",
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
    {
      icon: "shield",
      title: { en: "Safe and happy", sw: "Salama na furaha" },
      body: {
        en: "A secure, clean environment where children love to come.",
        sw: "Mazingira salama na safi ambayo watoto hupenda kuja.",
      },
    },
    {
      icon: "trophy",
      title: { en: "Clubs, sports and arts", sw: "Vilabu, michezo na sanaa" },
      body: {
        en: "Football, netball, music, drawing and clubs that build confidence.",
        sw: "Mpira wa miguu, netiboli, muziki, uchoraji na vilabu vinavyojenga kujiamini.",
      },
    },
    {
      icon: "globe",
      title: { en: "English and Kiswahili", sw: "Kiingereza na Kiswahili" },
      body: {
        en: "Children learn to read, write and speak with confidence in both languages.",
        sw: "Watoto hujifunza kusoma, kuandika na kuzungumza kwa kujiamini katika lugha zote mbili.",
      },
    },
  ],
  about: {
    eyebrow: { en: "About JUVIKI", sw: "Kuhusu JUVIKI" },
    title: {
      en: "A school family rooted in the Southern Highlands",
      sw: "Familia ya shule iliyojikita Nyanda za Juu Kusini",
    },
    body: {
      en: "JUVIKI Schools began with one simple promise: every child deserves a school where they are known, safe and challenged to do their best. Today Riverside in Mbeya City and Juviki in Makambako share the same values, the same care and the same high standards, while each keeps its own local character.",
      sw: "JUVIKI Schools ilianza na ahadi moja rahisi: kila mtoto anastahili shule ambapo anajulikana, yuko salama na anahimizwa kufanya bora yake. Leo Riverside jijini Mbeya na Juviki mjini Makambako zinashiriki maadili yale yale, upendo ule ule na viwango vile vile vya juu, huku kila moja ikidumisha utambulisho wake.",
    },
    highlights: [
      { icon: "shield", label: { en: "Safe, fenced grounds", sw: "Viwanja salama vyenye uzio" } },
      {
        icon: "users",
        label: { en: "Small, caring classes", sw: "Madarasa madogo yenye uangalizi" },
      },
      { icon: "utensils", label: { en: "Healthy school meals", sw: "Chakula bora shuleni" } },
      { icon: "bus", label: { en: "School transport", sw: "Usafiri wa shule" } },
    ],
    photo: {
      kind: "photo",
      key: "hero",
      alt: { en: "A JUVIKI school compound at sunrise", sw: "Eneo la shule ya JUVIKI alfajiri" },
    },
  },
  promise: {
    eyebrow: { en: "Our promise", sw: "Ahadi yetu" },
    title: {
      en: "We promise every child a bright future",
      sw: "Tunamwahidi kila mtoto mustakabali mwema",
    },
    items: [
      {
        caption: { en: "Curious minds", sw: "Akili zenye udadisi" },
        photo: {
          kind: "mock",
          icon: "flask",
          tone: "primary",
          alt: { en: "Pupils exploring a science lesson", sw: "Wanafunzi katika somo la sayansi" },
        },
      },
      {
        caption: { en: "Bright classrooms", sw: "Madarasa angavu" },
        photo: {
          kind: "photo",
          key: "makambako",
          alt: { en: "A bright JUVIKI classroom", sw: "Darasa angavu la JUVIKI" },
        },
      },
      {
        caption: { en: "Learning through play", sw: "Kujifunza kwa michezo" },
        photo: {
          kind: "mock",
          icon: "palette",
          tone: "sun",
          alt: { en: "Children painting together", sw: "Watoto wakichora pamoja" },
        },
      },
      {
        caption: { en: "Green, peaceful grounds", sw: "Mazingira ya kijani na tulivu" },
        photo: {
          kind: "photo",
          key: "riverside",
          alt: { en: "Riverside school beside the stream", sw: "Shule ya Riverside kando ya mto" },
        },
      },
    ],
  },
  director: {
    name: { en: "Director's name", sw: "Jina la Mkurugenzi" },
    role: { en: "Director, JUVIKI Schools", sw: "Mkurugenzi, JUVIKI Schools" },
    phone: "+255765408208",
    message: {
      en: "Welcome to JUVIKI Schools. Our teachers are committed to giving every child a caring and challenging start in life. We believe that when school and home work together, children grow in knowledge, confidence and character. Our doors are always open to parents: come and visit us.",
      sw: "Karibu JUVIKI Schools. Walimu wetu wamejitoa kumpa kila mtoto mwanzo wa maisha wenye upendo na changamoto. Tunaamini kwamba shule na nyumbani vikishirikiana, watoto hukua kwa maarifa, kujiamini na maadili. Milango yetu iko wazi kwa wazazi wakati wote: karibuni mtutembelee.",
    },
    signOff: { en: "With warm regards", sw: "Kwa salamu za upendo" },
  },
  testimonials: [
    {
      quote: {
        en: "Our daughter started pre-primary shy and quiet. Two years later she reads to her little brother every evening. The teachers truly care.",
        sw: "Binti yetu alianza elimu ya awali akiwa na aibu na kimya. Miaka miwili baadaye anamsomea mdogo wake kila jioni. Walimu wanajali kweli.",
      },
      name: { en: "Parent, Standard II", sw: "Mzazi, Darasa la Pili" },
      school: "riverside",
    },
    {
      quote: {
        en: "Discipline, cleanliness and good results. We always know how our son is doing because the school keeps us informed.",
        sw: "Nidhamu, usafi na matokeo mazuri. Tunajua maendeleo ya mtoto wetu wakati wote kwa sababu shule hutujulisha.",
      },
      name: { en: "Parent, Standard V", sw: "Mzazi, Darasa la Tano" },
      school: "makambako",
    },
    {
      quote: {
        en: "The school offers a well-rounded education with sports, music and academics. Our children look forward to going to school every day.",
        sw: "Shule inatoa elimu kamili yenye michezo, muziki na masomo. Watoto wetu hutamani kwenda shule kila siku.",
      },
      name: { en: "Parents of two pupils", sw: "Wazazi wa wanafunzi wawili" },
      school: "riverside",
    },
    {
      quote: {
        en: "We moved to Makambako for work and found a school that feels like family. Our son settled in within a week.",
        sw: "Tulihamia Makambako kikazi na tukapata shule inayohisi kama familia. Mwanetu alizoea ndani ya wiki moja.",
      },
      name: { en: "Parent, Standard III", sw: "Mzazi, Darasa la Tatu" },
      school: "makambako",
    },
  ],
};
