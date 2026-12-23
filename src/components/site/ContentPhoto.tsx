import heroImg from "@/assets/hero-juviki.jpg";
import makambakoImg from "@/assets/school-makambako.jpg";
import riversideImg from "@/assets/school-riverside.jpg";
import { ICONS } from "@/components/site/icons";
import type { ContentPhoto as ContentPhotoData } from "@/content/school-site";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const PHOTOS = { hero: heroImg, riverside: riversideImg, makambako: makambakoImg } as const;

/** A content photo, or a styled stand-in with an icon until the real photo is supplied. */
export function ContentPhoto({
  photo,
  className,
  eager = false,
}: {
  photo: ContentPhotoData;
  className?: string;
  eager?: boolean;
}) {
  const { tr } = useLang();
  if (photo.kind === "photo") {
    return (
      <img
        src={PHOTOS[photo.key]}
        alt={tr(photo.alt)}
        loading={eager ? "eager" : "lazy"}
        className={cn("size-full object-cover", className)}
      />
    );
  }
  const Icon = ICONS[photo.icon];
  return (
    <div
      role="img"
      aria-label={tr(photo.alt)}
      className={cn(
        "relative grid size-full place-items-center overflow-hidden",
        photo.tone === "sun"
          ? "bg-linear-to-br from-sun/70 via-sun/40 to-accent text-sun-foreground"
          : "bg-linear-to-br from-primary via-primary/80 to-primary/55 text-primary-foreground",
        className,
      )}
    >
      <span className="pattern-dots absolute inset-0 opacity-15" aria-hidden="true" />
      <Icon className="relative size-1/3 max-h-24 max-w-24 opacity-90" strokeWidth={1.4} />
    </div>
  );
}
