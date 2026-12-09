import {
  BookOpen,
  Bus,
  FlaskConical,
  Globe,
  HeartHandshake,
  Music,
  Palette,
  ShieldCheck,
  Sprout,
  Trophy,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import type { IconKey } from "@/content/school-site";

/** Turns the icon names stored in content into icons. */
export const ICONS: Record<IconKey, LucideIcon> = {
  book: BookOpen,
  heart: HeartHandshake,
  shield: ShieldCheck,
  sprout: Sprout,
  users: Users,
  music: Music,
  trophy: Trophy,
  bus: Bus,
  utensils: UtensilsCrossed,
  palette: Palette,
  flask: FlaskConical,
  globe: Globe,
};
