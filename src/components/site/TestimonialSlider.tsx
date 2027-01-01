import type { SchoolColor } from "@juviki/core/schools";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useLang, type Text } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 6000;

export interface SlideQuote {
  quote: Text;
  /** Who said it, e.g. "Mama Neema". */
  name: Text;
  /** Small line under the name, e.g. "Parent, Standard III" or "Riverside · Mbeya". */
  detail?: Text | undefined;
  /** Colours the detail line in that school's colour. */
  color?: SchoolColor | undefined;
}

/** Parents' quotes that rotate on their own, pause on hover or focus, and stay still for reduced motion. */
export function TestimonialSlider({ items }: { items: SlideQuote[] }) {
  const { tr } = useLang();
  const [viewportRef, embla] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setSelected(embla.selectedScrollSnap());
    onSelect();
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  useEffect(() => {
    if (!embla || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => embla.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [embla, paused]);

  const prev = useCallback(() => embla?.scrollPrev(), [embla]);
  const next = useCallback(() => embla?.scrollNext(), [embla]);

  const arrow =
    "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground";

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={tr({ en: "Parents' words", sw: "Maneno ya wazazi" })}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="mx-auto max-w-4xl"
    >
      <Quote className="mx-auto size-14 fill-sun text-sun" aria-hidden="true" />
      <div className="mt-6 flex items-center gap-3 sm:gap-6">
        <button
          type="button"
          onClick={prev}
          className={cn(arrow, "hidden sm:grid")}
          aria-label={tr({ en: "Previous", sw: "Iliyotangulia" })}
        >
          <ChevronLeft className="size-5" />
        </button>
        <div ref={viewportRef} className="min-w-0 flex-1 overflow-hidden">
          <div className="flex">
            {items.map((t, i) => (
              <figure
                key={i}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} / ${items.length}`}
                className="min-w-0 shrink-0 grow-0 basis-full px-1 text-center"
              >
                <blockquote className="font-display text-xl leading-relaxed text-balance sm:text-2xl">
                  “{tr(t.quote)}”
                </blockquote>
                <figcaption className="mt-6">
                  <span className="block font-bold">{tr(t.name)}</span>
                  {t.detail ? (
                    <span
                      data-color={t.color}
                      className="mt-1 block text-sm font-bold uppercase tracking-widest text-primary"
                    >
                      {tr(t.detail)}
                    </span>
                  ) : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={next}
          className={cn(arrow, "hidden sm:grid")}
          aria-label={tr({ en: "Next", sw: "Inayofuata" })}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="mt-8 flex justify-center gap-2">
        {items.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => embla?.scrollTo(i)}
            aria-label={tr({ en: `Show quote ${i + 1}`, sw: `Onyesha ujumbe ${i + 1}` })}
            aria-current={selected === i}
            className={cn(
              "h-2.5 cursor-pointer rounded-full transition-all",
              selected === i ? "w-8 bg-primary" : "w-2.5 bg-primary/25 hover:bg-primary/50",
            )}
          />
        ))}
      </div>
    </div>
  );
}
