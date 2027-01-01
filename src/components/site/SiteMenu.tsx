import type { SchoolColor } from "@juviki/core/schools";
import { ChevronDown } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SheetClose } from "@/components/ui/sheet";
import { useLang } from "@/lib/i18n";
import { FITS_LAPTOP, menuWidths, type ShownMenuItem } from "@/lib/site-links";
import { cn } from "@/lib/utils";

import { SiteLink } from "./SiteLink";

const barLink =
  "nav-link relative px-3 py-2 text-sm font-bold text-foreground/75 transition-colors hover:text-primary data-[status=active]:text-primary";

/** The menu across the top on wide screens. Entries with links under them open a small menu. */
export function MenuBar({
  items,
  label,
  color,
}: {
  items: ShownMenuItem[];
  label: string;
  /** Gives the small menus the school's colour; they are drawn outside its page. */
  color?: SchoolColor;
}) {
  const { tr } = useLang();
  return (
    <nav
      aria-label={label}
      className={cn(
        "min-w-0 items-center gap-1",
        items.length > FITS_LAPTOP && "flex-wrap justify-end",
        menuWidths(items).bar,
      )}
    >
      {items.map((item, i) =>
        item.children.length === 0 && item.target ? (
          <SiteLink key={i} target={item.target} className={barLink}>
            {tr(item.label)}
          </SiteLink>
        ) : (
          <DropdownMenu key={i} modal={false}>
            <DropdownMenuTrigger
              className={cn(barLink, "inline-flex cursor-pointer items-center gap-1")}
            >
              {tr(item.label)}
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" data-color={color} className="min-w-48 p-1.5">
              {[
                ...(item.target ? [{ label: item.label, target: item.target }] : []),
                ...item.children,
              ].map((child, j) => (
                <DropdownMenuItem key={j} asChild>
                  <SiteLink
                    target={child.target}
                    className="cursor-pointer px-3 py-2 font-semibold data-[status=active]:text-primary"
                  >
                    {tr(child.label)}
                  </SiteLink>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      )}
    </nav>
  );
}

const sheetLink =
  "rounded-lg px-4 font-bold hover:bg-accent data-[status=active]:bg-primary data-[status=active]:text-primary-foreground";

/** The same menu inside the phone menu, with every link in view. */
export function MenuSheet({ items, label }: { items: ShownMenuItem[]; label: string }) {
  const { tr } = useLang();
  return (
    <nav aria-label={label} className="flex flex-col p-3">
      {items.map((item, i) => {
        const entry = item.target ? (
          <SheetClose asChild key={i}>
            <SiteLink target={item.target} className={cn(sheetLink, "py-3 text-base")}>
              {tr(item.label)}
            </SiteLink>
          </SheetClose>
        ) : (
          <p key={i} className="px-4 pb-1 pt-3 text-base font-bold">
            {tr(item.label)}
          </p>
        );
        if (item.children.length === 0) return entry;
        return (
          <div key={i} className="flex flex-col">
            {entry}
            <ul className="mb-1 ml-4 border-l-2 border-border pl-2">
              {item.children.map((child, j) => (
                <li key={j} className="flex flex-col">
                  <SheetClose asChild>
                    <SiteLink target={child.target} className={cn(sheetLink, "py-2 text-sm")}>
                      {tr(child.label)}
                    </SiteLink>
                  </SheetClose>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
