import { Globe, Inbox, LayoutDashboard, Settings, type LucideIcon } from "lucide-react";

import type { Text } from "@/lib/i18n";
import type { StaffSession } from "@/lib/portal.functions";

export type PortalPath =
  | "/dashboard"
  | "/website/sections"
  | "/website/staff"
  | "/website/news"
  | "/website/photos"
  | "/website/fees"
  | "/website/admissions-text"
  | "/admissions/applications"
  | "/admissions/enquiries"
  | "/settings/account";

export interface MenuLink {
  to: PortalPath;
  label: Text;
}

export interface MenuGroup {
  title: Text;
  links: MenuLink[];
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
        ],
      },
      {
        title: { en: "Content", sw: "Maudhui" },
        links: [
          { to: "/website/news", label: { en: "News", sw: "Taarifa" } },
          { to: "/website/staff", label: { en: "Staff profiles", sw: "Wafanyakazi" } },
          { to: "/website/photos", label: { en: "Photos", sw: "Picha" } },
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
    ],
  },
];

export function currentProduct(pathname: string): Product | undefined {
  return PRODUCTS.find((p) => pathname === p.prefix || pathname.startsWith(`${p.prefix}/`));
}
