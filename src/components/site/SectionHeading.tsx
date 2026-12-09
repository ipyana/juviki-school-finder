import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "center",
  tone = "default",
  className,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  align?: "center" | "left";
  tone?: "default" | "inverse";
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <p
        className={cn(
          "inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em]",
          tone === "inverse" ? "text-sun" : "text-primary",
        )}
      >
        <span className="h-px w-8 bg-current" aria-hidden="true" />
        {eyebrow}
        {align === "center" ? <span className="h-px w-8 bg-current" aria-hidden="true" /> : null}
      </p>
      <h2 className="mt-3 text-3xl font-semibold leading-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {lead ? (
        <p
          className={cn(
            "mt-4 text-lg",
            tone === "inverse" ? "opacity-85" : "text-muted-foreground",
          )}
        >
          {lead}
        </p>
      ) : null}
    </div>
  );
}
