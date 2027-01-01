import { schoolTowns } from "@juviki/core/schools";
import { Clock, MapPin, Menu, Phone } from "lucide-react";
import { useEffect, useState } from "react";

import { Logo } from "@/components/site/Logo";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
import { SiteLink } from "@/components/site/SiteLink";
import { MenuBar, MenuSheet } from "@/components/site/SiteMenu";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useGroupContent } from "@/lib/site-content";
import { useLang } from "@/lib/i18n";
import { formatPhone } from "@/lib/schools";
import { menuWidths, resolveLink, shownLinks, shownMenu } from "@/lib/site-links";
import { cn } from "@/lib/utils";

/** `onMainPage`: on the main page itself, where the menu only scrolls. */
export function GroupHeader({ onMainPage }: { onMainPage: boolean }) {
  const { site, schools, links: ctx } = useGroupContent();
  const towns = schoolTowns(schools).join(" · ");
  const { tr } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = { ...ctx, onMainPage };
  const menu = shownMenu(site.menu, links);
  const button = shownLinks([site.menuButton], links)[0];
  const top = resolveLink("site:home", links)!;

  return (
    <>
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2 text-xs font-semibold">
          <div className="flex min-w-0 items-center gap-5">
            {/* Only two fit beside the rest; every school's number is in the menu and the footer. */}
            {schools.slice(0, 2).map((s) => (
              <a
                key={s.slug}
                href={`tel:${s.phone}`}
                className="hidden items-center gap-1.5 hover:text-sun sm:inline-flex"
              >
                <Phone className="size-3.5" />
                <span className="opacity-80">{s.shortName}:</span> {formatPhone(s.phone)}
              </a>
            ))}
            <span className="inline-flex min-w-0 items-center gap-1.5 sm:hidden">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{towns}</span>
            </span>
            <span className="hidden items-center gap-1.5 opacity-85 xl:inline-flex">
              <Clock className="size-3.5" />
              {tr(site.hours)}
            </span>
          </div>
          <LanguageSwitch />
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
          <SiteLink target={top} className="flex min-w-0 items-center gap-3">
            <Logo
              src={site.branding.logo}
              className={cn("shrink-0 transition-all", scrolled ? "size-10" : "size-12")}
            />
            <span className="min-w-0">
              <span className="block truncate font-display text-xl font-semibold leading-tight">
                JUVIKI Schools
              </span>
              <span className="block truncate text-[0.7rem] font-bold uppercase tracking-[0.18em] text-primary">
                {towns}
              </span>
            </span>
          </SiteLink>

          <MenuBar items={menu} label={tr({ en: "Main page sections", sw: "Sehemu za ukurasa" })} />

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
                className="w-[86vw] max-w-sm bg-background p-0 text-foreground"
              >
                <SheetHeader className="border-b border-border p-5 text-left">
                  <SheetTitle className="flex items-center gap-3 font-display">
                    <Logo src={site.branding.logo} className="size-9" />
                    JUVIKI Schools
                  </SheetTitle>
                </SheetHeader>
                <MenuSheet
                  items={menu}
                  label={tr({ en: "Main page sections", sw: "Sehemu za ukurasa" })}
                />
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
                  {schools.map((s) => (
                    <a
                      key={s.slug}
                      href={`tel:${s.phone}`}
                      className="flex items-center gap-2 font-semibold"
                    >
                      <Phone className="size-4 text-primary" />
                      {s.shortName}: {formatPhone(s.phone)}
                    </a>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
    </>
  );
}
