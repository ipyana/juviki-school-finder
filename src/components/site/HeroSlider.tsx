import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import type { HeroSlide } from "@/content/school-site";
import { useLang } from "@/lib/i18n";
import type { SchoolSlug } from "@/lib/schools";
import { cn } from "@/lib/utils";

const INTERVAL_MS = 7000;

export function HeroSlider({ slides, school }: { slides: HeroSlide[]; school: SchoolSlug }) {
  const { tr } = useLang();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => go(index + 1), INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [index, paused, count, go]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={tr({ en: "Welcome", sw: "Karibu" })}
      className="relative isolate flex min-h-[560px] items-center overflow-hidden bg-foreground text-white sm:min-h-[640px] lg:h-[calc(100svh-7.5rem)] lg:max-h-[760px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {slides.map((slide, i) => (
        <img
          key={i}
          src={slide.image}
          alt=""
          aria-hidden="true"
          fetchPriority={i === 0 ? "high" : "low"}
          loading={i === 0 ? "eager" : "lazy"}
          className={cn(
            "hero-image absolute inset-0 -z-20 size-full object-cover transition-opacity duration-1000",
            i === index ? "opacity-100" : "opacity-0",
          )}
          data-active={i === index}
        />
      ))}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/55 to-black/10"
        aria-hidden="true"
      />

      <div className="mx-auto w-full max-w-7xl px-5 pb-28 pt-16 sm:pt-20">
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}`}
            hidden={i !== index}
            className="max-w-2xl"
          >
            <p className="hero-rise inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-sun">
              <span className="h-px w-10 bg-sun" aria-hidden="true" />
              {tr(slide.eyebrow)}
            </p>
            {i === 0 ? (
              <h1 className="hero-rise mt-5 text-4xl font-semibold leading-[1.08] text-balance [animation-delay:120ms] sm:text-6xl">
                {tr(slide.title)}
              </h1>
            ) : (
              <p className="hero-rise mt-5 font-display text-4xl font-semibold leading-[1.08] text-balance [animation-delay:120ms] sm:text-6xl">
                {tr(slide.title)}
              </p>
            )}
            <p className="hero-rise mt-6 max-w-xl text-lg text-white/85 [animation-delay:240ms]">
              {tr(slide.body)}
            </p>
            <div className="hero-rise mt-9 flex flex-wrap gap-3 [animation-delay:360ms]">
              <Button
                asChild
                size="lg"
                className="h-12 rounded-full bg-sun px-7 text-sun-foreground hover:bg-sun/90"
              >
                <Link to="/$school/apply" params={{ school }}>
                  {tr({ en: "Apply now", sw: "Omba sasa" })}
                  <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-white/70 bg-transparent px-7 text-white hover:bg-white hover:text-foreground"
              >
                <Link to="/$school/about" params={{ school }}>
                  {tr({ en: "Discover our school", sw: "Ifahamu shule yetu" })}
                </Link>
              </Button>
            </div>
          </div>
        ))}
        {count > 1 ? (
          <div className="mt-12 flex items-center gap-4">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label={tr({ en: "Previous slide", sw: "Slaidi iliyotangulia" })}
              className="grid size-10 cursor-pointer place-items-center rounded-full border border-white/50 transition-colors hover:bg-white hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </button>
            <div className="flex gap-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${tr({ en: "Slide", sw: "Slaidi" })} ${i + 1}`}
                  aria-current={i === index}
                  className={cn(
                    "h-1.5 cursor-pointer rounded-full transition-all",
                    i === index ? "w-10 bg-sun" : "w-5 bg-white/50 hover:bg-white",
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label={tr({ en: "Next slide", sw: "Slaidi inayofuata" })}
              className="grid size-10 cursor-pointer place-items-center rounded-full border border-white/50 transition-colors hover:bg-white hover:text-foreground"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
