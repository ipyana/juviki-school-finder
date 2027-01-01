import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Published / Hidden pill used in every content table. */
export function StatusBadge({ published }: { published: boolean }) {
  const { tr } = useLang();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold",
        published
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-border bg-secondary text-muted-foreground",
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", published ? "bg-primary" : "bg-muted-foreground")}
        aria-hidden="true"
      />
      {published
        ? tr({ en: "Published", sw: "Imechapishwa" })
        : tr({ en: "Hidden", sw: "Imefichwa" })}
    </span>
  );
}
