import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Check, ChevronsUpDown, LogOut, Search, UserRound } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Crest } from "@/components/Crest";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/lib/i18n";
import type { StaffSession } from "@/lib/portal.functions";
import { useSchoolScope } from "@/lib/school-scope";
import { cn } from "@/lib/utils";

import { currentProduct, PRODUCTS, visibleMenu, type PortalPath } from "./nav";

/**
 * The portal frame, laid out like a cloud dashboard: an icon rail for the big areas, a menu
 * column for the pages inside the current area, and a top bar with the school switcher,
 * search and the account menu.
 */
export function AppShell({ session, children }: { session: StaffSession; children: ReactNode }) {
  const { tr } = useLang();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const products = PRODUCTS.filter((p) => p.visible(session));
  const product = currentProduct(pathname);
  const menu = product ? visibleMenu(product, session) : [];
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-screen overflow-hidden bg-background text-foreground">
        {/* Icon rail */}
        <nav
          aria-label={tr({ en: "Portal areas", sw: "Maeneo ya mfumo" })}
          className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border bg-card py-3"
        >
          <Link to="/dashboard" className="mb-3" aria-label="JUVIKI Portal">
            <Crest className="size-8" />
          </Link>
          {products.map((p) => {
            const active = product?.prefix === p.prefix;
            return (
              <Tooltip key={p.prefix}>
                <TooltipTrigger asChild>
                  <Link
                    to={p.to}
                    aria-label={tr(p.label)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                      active && "bg-secondary text-foreground",
                    )}
                  >
                    <p.icon className="size-5" aria-hidden="true" />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">{tr(p.label)}</TooltipContent>
              </Tooltip>
            );
          })}
        </nav>

        {/* Menu column for the current area */}
        {product && menu.length > 0 ? (
          <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-card md:flex">
            <div className="flex h-12 items-center border-b border-border px-4">
              <h2 className="font-display text-base font-semibold">{tr(product.label)}</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {menu.map((group) => (
                <div key={group.title.en} className="mb-5">
                  <p className="mb-1 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {tr(group.title)}
                  </p>
                  {group.links.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className="block rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
                      activeProps={{ className: "bg-secondary font-semibold text-foreground" }}
                    >
                      {tr(link.label)}
                    </Link>
                  ))}
                  {group.later?.map((label) => (
                    <p
                      key={label.en}
                      className="flex items-center justify-between px-2 py-1.5 text-sm text-muted-foreground/70"
                    >
                      {tr(label)}
                      <span className="rounded-full border border-border px-2 text-xs">
                        {tr({ en: "Later", sw: "Baadaye" })}
                      </span>
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </aside>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar session={session} onSearch={() => setSearchOpen(true)} />
          {/* The area's links on small screens, where the menu column is hidden */}
          {product && menu.length > 0 ? (
            <div className="flex gap-1 overflow-x-auto border-b border-border bg-card px-3 py-2 md:hidden">
              {menu
                .flatMap((g) => g.links)
                .map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="shrink-0 rounded-md px-2.5 py-1 text-sm text-muted-foreground"
                    activeProps={{ className: "bg-secondary font-semibold text-foreground" }}
                  >
                    {tr(link.label)}
                  </Link>
                ))}
            </div>
          ) : null}
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-6xl px-5 py-6">{children}</div>
          </main>
        </div>
      </div>
      <SearchDialog session={session} open={searchOpen} onOpenChange={setSearchOpen} />
    </TooltipProvider>
  );
}

function TopBar({ session, onSearch }: { session: StaffSession; onSearch: () => void }) {
  const { tr, lang, setLang } = useLang();
  const { details, schools, setSchool } = useSchoolScope();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await authClient.signOut();
    navigate({ to: "/sign-in", replace: true });
  }

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-card px-3">
      <span className="hidden text-sm font-semibold sm:inline">JUVIKI Schools</span>
      <span className="hidden text-muted-foreground sm:inline" aria-hidden="true">
        /
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-semibold hover:bg-secondary">
          {details.name}
          <ChevronsUpDown className="size-3.5 text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">{tr({ en: "Change school", sw: "Badili shule" })}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>{tr({ en: "School", sw: "Shule" })}</DropdownMenuLabel>
          {schools.map(({ slug, name, isPublished }) => (
            <DropdownMenuItem key={slug} onSelect={() => setSchool(slug)}>
              <Check
                className={cn("size-4", slug !== details.slug && "opacity-0")}
                aria-hidden="true"
              />
              {name}
              {isPublished ? null : (
                <span className="text-xs text-muted-foreground">
                  {tr({ en: "Hidden", sw: "Imefichwa" })}
                </span>
              )}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <button
        type="button"
        onClick={onSearch}
        className="ml-auto flex h-8 w-44 items-center gap-2 rounded-md border border-border bg-background px-2.5 text-sm text-muted-foreground hover:border-primary sm:w-64"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="flex-1 text-left">{tr({ en: "Search…", sw: "Tafuta…" })}</span>
        <kbd className="hidden rounded border border-border px-1.5 text-[10px] font-semibold sm:inline">
          Ctrl K
        </kbd>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger
          className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
          aria-label={tr({ en: "Account menu", sw: "Menyu ya akaunti" })}
        >
          {(session.name || session.email).slice(0, 1).toUpperCase()}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <span className="block truncate font-semibold">{session.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{session.email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/settings/account">
              <UserRound className="size-4" aria-hidden="true" />
              {tr({ en: "Account settings", sw: "Mipangilio ya akaunti" })}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setLang(lang === "en" ? "sw" : "en")}>
            <span className="w-4 text-center text-xs font-bold">{lang === "en" ? "SW" : "EN"}</span>
            {lang === "en" ? "Kiswahili" : "English"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={signOut}>
            <LogOut className="size-4" aria-hidden="true" />
            {tr({ en: "Sign out", sw: "Ondoka" })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

function SearchDialog({
  session,
  open,
  onOpenChange,
}: {
  session: StaffSession;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { tr } = useLang();
  const navigate = useNavigate();
  const { schools, setSchool } = useSchoolScope();
  const go = (to: PortalPath) => {
    onOpenChange(false);
    navigate({ to });
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder={tr({ en: "Go to a page or school…", sw: "Nenda kwenye ukurasa au shule…" })}
      />
      <CommandList>
        <CommandEmpty>{tr({ en: "Nothing found.", sw: "Hakuna kilichopatikana." })}</CommandEmpty>
        {PRODUCTS.filter((p) => p.visible(session)).map((p) => (
          <CommandGroup key={p.prefix} heading={tr(p.label)}>
            {(p.menu.length > 0
              ? visibleMenu(p, session).flatMap((g) => g.links)
              : [{ to: p.to, label: p.label }]
            ).map((link) => (
              <CommandItem
                key={link.to}
                value={`${tr(p.label)} ${tr(link.label)}`}
                onSelect={() => go(link.to)}
              >
                <p.icon className="size-4" aria-hidden="true" />
                {tr(link.label)}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        {schools.length > 1 ? (
          <CommandGroup heading={tr({ en: "Switch school", sw: "Badili shule" })}>
            {schools.map(({ slug, name }) => (
              <CommandItem
                key={slug}
                value={`school ${name}`}
                onSelect={() => {
                  setSchool(slug);
                  onOpenChange(false);
                }}
              >
                {name}
              </CommandItem>
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </CommandDialog>
  );
}
