import { Link } from "@tanstack/react-router";

import { useLang } from "@/lib/i18n";
import { formatPhone, SCHOOLS } from "@/lib/schools";

import { Crest } from "./Crest";

export function SiteFooter() {
  const { tr } = useLang();
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[1.2fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-primary-foreground p-1.5">
              <Crest className="size-8" />
            </span>
            <span className="font-display text-xl font-semibold">JUVIKI Schools</span>
          </div>
          <p className="mt-4 max-w-sm text-sm opacity-85">
            {tr({
              en: "Pre-primary and primary education for families in Mbeya and Makambako, Tanzania.",
              sw: "Elimu ya awali na ya msingi kwa familia za Mbeya na Makambako, Tanzania.",
            })}
          </p>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-widest opacity-80">
            {tr({ en: "Our schools", sw: "Shule zetu" })}
          </h2>
          <ul className="mt-4 space-y-3 text-sm">
            {SCHOOLS.map((s) => (
              <li key={s.slug}>
                <Link
                  to="/$school"
                  params={{ school: s.slug }}
                  className="font-semibold hover:underline"
                >
                  {s.name}
                </Link>
                <span className="block opacity-80">
                  {s.town} ·{" "}
                  <a href={`tel:${s.phone}`} className="hover:underline">
                    {formatPhone(s.phone)}
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-primary-foreground/20 px-5 py-4 text-center text-xs opacity-80">
        © {new Date().getFullYear()} JUVIKI Schools ·{" "}
        <Link to="/staff" className="underline underline-offset-2">
          {tr({ en: "Staff", sw: "Wafanyakazi" })}
        </Link>
      </div>
    </footer>
  );
}
