import { Globe, Inbox, LayoutDashboard, Plug, Settings, type LucideIcon } from "lucide-react";

import type { Text } from "@/lib/i18n";
import type { StaffSession } from "@/lib/portal.functions";

export type PortalPath =
  | "/dashboard"
  | "/website/sections"
  | "/website/schools"
  | "/website/main-site"
  | "/website/pages"
  | "/website/main-pages"
  | "/website/staff"
  | "/website/news"
  | "/website/photos"
  | "/website/library"
  | "/website/main-library"
  | "/website/fees"
  | "/website/admissions-text"
  | "/admissions/applications"
  | "/admissions/enquiries"
  | "/providers/email"
  | "/providers/sms"
  | "/providers/email-templates"
  | "/providers/sms-templates"
  | "/settings/account"
  | "/settings/users"
  | "/settings/activity";

export interface MenuLink {
  to: PortalPath;
  label: Text;
}

export interface MenuGroup {
  title: Text;
  links: MenuLink[];
  /** Named in the menu but not built yet, so not links. */
  later?: Text[];
  /** Hide the whole group from people without the role it needs. */
  visible?: (s: StaffSession) => boolean;
}

export interface Product {
  /** Address prefix that marks this product as the current one. */
  prefix: string;
  to: PortalPath;
  label: Text;
  icon: LucideIcon;
  visible: (s: StaffSession) => boolean;
  /** The second column of links, like a dashboard's product menu. Empty for single pages. */
  menu: MenuGroup[];
}

/**
 * Every part of the portal. A new module (staff profiles, pages, student records) is one more
 * entry here plus its routes under routes/_app/.
 */
export const PRODUCTS: Product[] = [
  {
    prefix: "/dashboard",
    to: "/dashboard",
    label: { en: "Home", sw: "Mwanzo" },
    icon: LayoutDashboard,
    visible: () => true,
    menu: [],
  },
  {
    prefix: "/website",
    to: "/website/sections",
    label: { en: "Website", sw: "Tovuti" },
    icon: Globe,
    visible: (s) => s.contentSchools.length > 0,
    menu: [
      {
        title: { en: "Site", sw: "Tovuti" },
        links: [
          {
            to: "/website/sections",
            label: { en: "Pages and sections", sw: "Kurasa na sehemu" },
          },
          { to: "/website/pages", label: { en: "Extra pages", sw: "Kurasa za ziada" } },
        ],
      },
      {
        title: { en: "Main site", sw: "Tovuti kuu" },
        visible: (s) => s.isSuperAdmin,
        links: [
          { to: "/website/schools", label: { en: "Schools", sw: "Shule" } },
          {
            to: "/website/main-site",
            label: { en: "JUVIKI Schools page", sw: "Ukurasa wa JUVIKI Schools" },
          },
          {
            to: "/website/main-pages",
            label: { en: "JUVIKI extra pages", sw: "Kurasa za ziada za JUVIKI" },
          },
          {
            to: "/website/main-library",
            label: { en: "JUVIKI photo library", sw: "Maktaba ya picha ya JUVIKI" },
          },
        ],
      },
      {
        title: { en: "Content", sw: "Maudhui" },
        links: [
          { to: "/website/news", label: { en: "News", sw: "Taarifa" } },
          { to: "/website/staff", label: { en: "Staff profiles", sw: "Wafanyakazi" } },
          { to: "/website/photos", label: { en: "Gallery", sw: "Matunzio ya picha" } },
          { to: "/website/library", label: { en: "Photo library", sw: "Maktaba ya picha" } },
          { to: "/website/fees", label: { en: "Fees", sw: "Ada" } },
          {
            to: "/website/admissions-text",
            label: { en: "Admissions text", sw: "Maelezo ya udahili" },
          },
        ],
      },
    ],
  },
  {
    prefix: "/admissions",
    to: "/admissions/applications",
    label: { en: "Admissions", sw: "Udahili" },
    icon: Inbox,
    visible: (s) => s.admissionsSchools.length > 0,
    menu: [
      {
        title: { en: "From the website", sw: "Kutoka tovuti" },
        links: [
          { to: "/admissions/applications", label: { en: "Applications", sw: "Maombi" } },
          { to: "/admissions/enquiries", label: { en: "Enquiries", sw: "Maswali" } },
        ],
      },
    ],
  },
  {
    prefix: "/providers",
    to: "/providers/email",
    label: { en: "Providers", sw: "Watoa huduma" },
    icon: Plug,
    visible: (s) => s.isSuperAdmin,
    menu: [
      {
        title: { en: "Services", sw: "Huduma" },
        links: [
          { to: "/providers/email", label: { en: "Email", sw: "Barua pepe" } },
          { to: "/providers/sms", label: { en: "SMS", sw: "SMS" } },
        ],
        later: [{ en: "Payments", sw: "Malipo" }],
      },
      {
        title: { en: "Messages", sw: "Ujumbe" },
        links: [
          {
            to: "/providers/email-templates",
            label: { en: "Email templates", sw: "Violezo vya barua pepe" },
          },
          {
            to: "/providers/sms-templates",
            label: { en: "SMS templates", sw: "Violezo vya SMS" },
          },
        ],
      },
    ],
  },
  {
    prefix: "/settings",
    to: "/settings/account",
    label: { en: "Settings", sw: "Mipangilio" },
    icon: Settings,
    visible: () => true,
    menu: [
      {
        title: { en: "You", sw: "Wewe" },
        links: [{ to: "/settings/account", label: { en: "Account", sw: "Akaunti" } }],
      },
      {
        title: { en: "Team", sw: "Timu" },
        visible: (s) => s.userAdminSchools.length > 0,
        links: [
          { to: "/settings/users", label: { en: "Users and roles", sw: "Watumiaji na majukumu" } },
          { to: "/settings/activity", label: { en: "Activity log", sw: "Kumbukumbu ya shughuli" } },
        ],
      },
    ],
  },
];

export function currentProduct(pathname: string): Product | undefined {
  return PRODUCTS.find((p) => pathname === p.prefix || pathname.startsWith(`${p.prefix}/`));
}

/** A product's menu groups that this person may see. */
export function visibleMenu(product: Product, session: StaffSession): MenuGroup[] {
  return product.menu.filter((g) => g.visible?.(session) ?? true);
}
