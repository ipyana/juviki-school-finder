import type { PageLink } from "@juviki/core/site-content/pages";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Clock, Mail, Menu, Phone } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { SchoolSiteContent } from "@/content/school-site";
import { useLang } from "@/lib/i18n";
import { formatPhone, type School } from "@/lib/schools";
import { menuWidths, shownLinks, shownMenu } from "@/lib/site-links";
import { cn } from "@/lib/utils";

import { Logo } from "./Logo";
import { LanguageSwitch } from "./LanguageSwitch";
import { SiteLink } from "./SiteLink";
import { MenuBar, MenuSheet } from "./SiteMenu";

export function SchoolHeader({
  school,
  mainSiteUrl,
  site,
  pages,
}: {
  school: School;
  mainSiteUrl: string | null;
  site: SchoolSiteContent;
  pages: PageLink[];
}) {
  const { contact } = site;
  const { logo } = site.branding;
  const links = { site: school.slug, pages };
  const menu = shownMenu(site.menu, links);
  const button = shownLinks([site.menuButton], links)[0];
  const { tr } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const allSchools = tr({ en: "All JUVIKI Schools", sw: "Shule zote za JUVIKI" });
  const allSchoolsLink = mainSiteUrl ? (
    <a href={mainSiteUrl} className="inline-flex items-center gap-1.5 hover:text-sun">
      <ArrowLeft className="size-3.5" />
      {allSchools}
    </a>
  ) : (
    <Link to="/" className="inline-flex items-center gap-1.5 hover:text-sun">
      <ArrowLeft className="size-3.5" />
      {allSchools}
    </Link>
  );

  return (
    <>
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2 text-xs font-semibold">
          <div className="flex min-w-0 items-center gap-5">
            <a
              href={`tel:${school.phone}`}
              className="inline-flex items-center gap-1.5 hover:text-sun"
            >
              <Phone className="size-3.5" />
              {formatPhone(school.phone)}
            </a>
            <a
              href={`mailto:${contact.email}`}
              className="hidden items-center gap-1.5 hover:text-sun md:inline-flex"
            >
              <Mail className="size-3.5" />
              {contact.email}
            </a>
            <span className="hidden items-center gap-1.5 opacity-85 lg:inline-flex">
              <Clock className="size-3.5" />
              {tr(contact.hours)}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden sm:inline">{allSchoolsLink}</span>
            <LanguageSwitch />
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-40 border-b bg-background/95 backdrop-blur transition-shadow",
          scrolled ? "border-border shadow-md" : "border-transparent",
        )}
      >
        <div
          className={cn(
            "mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 transition-[padding]",
            scrolled ? "py-2.5" : "py-4",
          )}
        >
          <Link
            to="/$school"
            params={{ school: school.slug }}
            className="flex min-w-0 items-center gap-3"
          >
            <Logo
              src={logo}
              className={cn("shrink-0 transition-all", scrolled ? "size-10" : "size-12")}
            />
            <span className="min-w-0">
              <span className="block truncate font-display text-lg font-semibold leading-tight sm:text-xl">
                <span className="sm:hidden">{school.shortName}</span>
                <span className="hidden sm:inline">{school.name}</span>
              </span>
              <span className="block truncate text-[0.7rem] font-bold uppercase tracking-[0.18em] text-primary">
                {school.town} · Tanzania
              </span>
            </span>
          </Link>

          <MenuBar
            items={menu}
            label={tr({ en: "School pages", sw: "Kurasa za shule" })}
            color={school.color}
          />

          <div className="flex shrink-0 items-center gap-2">
            {button ? (
              <Button
                asChild
                className="hidden rounded-full bg-sun px-5 font-bold text-sun-foreground shadow-sm hover:bg-sun/85 sm:inline-flex"
              >
                <SiteLink target={button.target}>{tr(button.label)}</SiteLink>
              </Button>
            ) : null}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className={cn("rounded-full", menuWidths(menu).button)}
                  aria-label={tr({ en: "Open menu", sw: "Fungua menyu" })}
                >
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="right"
                data-color={school.color}
                className="w-[86vw] max-w-sm bg-background p-0 text-foreground"
              >
                <SheetHeader className="border-b border-border p-5 text-left">
                  <SheetTitle className="flex items-center gap-3 font-display">
                    <Logo src={logo} className="size-9" />
                    {school.shortName}
                  </SheetTitle>
                </SheetHeader>
                <MenuSheet items={menu} label={tr({ en: "School pages", sw: "Kurasa za shule" })} />
                <div className="space-y-4 border-t border-border p-5 text-sm">
                  {button ? (
                    <SheetClose asChild>
                      <Button
                        asChild
                        className="w-full rounded-full bg-sun font-bold text-sun-foreground hover:bg-sun/85"
                      >
                        <SiteLink target={button.target}>{tr(button.label)}</SiteLink>
                      </Button>
                    </SheetClose>
                  ) : null}
                  <a href={`tel:${school.phone}`} className="flex items-center gap-2 font-semibold">
                    <Phone className="size-4 text-primary" />
                    {formatPhone(school.phone)}
                  </a>
                  <div className="font-semibold text-muted-foreground">{allSchoolsLink}</div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}
