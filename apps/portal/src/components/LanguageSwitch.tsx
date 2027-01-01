import { useLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Lang; label: string; name: string }[] = [
  { value: "en", label: "EN", name: "English" },
  { value: "sw", label: "SW", name: "Kiswahili" },
];

export function LanguageSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div
      role="group"
      aria-label="Language / Lugha"
      className="inline-flex shrink-0 rounded-full border border-border bg-card p-0.5"
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-label={o.name}
          aria-pressed={lang === o.value}
          onClick={() => setLang(o.value)}
          className={cn(
            "cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors",
            lang === o.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
