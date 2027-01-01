import { Clock, MapPin, Menu, Phone } from "lucide-react";
import { useEffect, useState } from "react";

import { Logo } from "@/components/site/Logo";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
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
import { formatPhone, SCHOOLS } from "@/lib/schools";
import { cn } from "@/lib/utils";

/** Sections of the main page that the menu jumps to. */
export const GROUP_NAV = [
  { href: "#schools", label: { en: "Our schools", sw: "Shule zetu" } },
  { href: "#why", label: { en: "Why JUVIKI", sw: "Kwa nini JUVIKI" } },
  { href: "#about", label: { en: "About us", sw: "Kuhusu sisi" } },
  { href: "#parents", label: { en: "Parents", sw: "Wazazi" } },
  { href: "#contact", label: { en: "Contact", sw: "Mawasiliano" } },
] as const;

export function GroupHeader() {
  const { site } = useGroupContent();
  const { tr } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const apply = tr({ en: "Apply online", sw: "Omba nafasi" });

  return (
    <>
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-2 text-xs font-semibold">
          <div className="flex min-w-0 items-center gap-5">
            {SCHOOLS.map((s) => (
              <a
                key={s.slug}
                href={`tel:${s.phone}`}
                className="hidden items-center gap-1.5 hover:text-sun sm:inline-flex"
              >
                <Phone className="size-3.5" />
                <span className="opacity-80">{s.shortName}:</span> {formatPhone(s.phone)}
              </a>
            ))}
            <span className="inline-flex items-center gap-1.5 sm:hidden">
              <MapPin className="size-3.5" />
              Mbeya · Makambako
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
          <a href="#top" className="flex min-w-0 items-center gap-3">
            <Logo
              src={site.branding.logo}
              className={cn("shrink-0 transition-all", scrolled ? "size-10" : "size-12")}
            />
            <span className="min-w-0">
              <span className="block truncate font-display text-xl font-semibold leading-tight">
                JUVIKI Schools
              </span>
              <span className="block truncate text-[0.7rem] font-bold uppercase tracking-[0.18em] text-primary">
                Mbeya · Makambako
              </span>
            </span>
          </a>

          <nav
            aria-label={tr({ en: "Main page sections", sw: "Sehemu za ukurasa" })}
            className="hidden items-center gap-1 lg:flex"
          >
            {GROUP_NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="nav-link relative px-3 py-2 text-sm font-bold text-foreground/75 transition-colors hover:text-primary"
              >
                {tr(item.label)}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              asChild
              className="hidden rounded-full bg-sun px-5 font-bold text-sun-foreground shadow-sm hover:bg-sun/85 sm:inline-flex"
            >
              <a href="#schools">{apply}</a>
            </Button>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="rounded-full lg:hidden"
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
                <nav
                  aria-label={tr({ en: "Main page sections", sw: "Sehemu za ukurasa" })}
                  className="flex flex-col p-3"
                >
                  {GROUP_NAV.map((item) => (
                    <SheetClose asChild key={item.href}>
                      <a
                        href={item.href}
                        className="rounded-lg px-4 py-3 text-base font-bold hover:bg-accent"
                      >
                        {tr(item.label)}
                      </a>
                    </SheetClose>
                  ))}
                </nav>
                <div className="space-y-4 border-t border-border p-5 text-sm">
                  <SheetClose asChild>
                    <Button
                      asChild
                      className="w-full rounded-full bg-sun font-bold text-sun-foreground hover:bg-sun/85"
                    >
                      <a href="#schools">{apply}</a>
                    </Button>
                  </SheetClose>
                  {SCHOOLS.map((s) => (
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
