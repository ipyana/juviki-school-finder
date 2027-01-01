import type { PageBlock } from "@juviki/core/site-content/pages";
import { ArrowRight } from "lucide-react";
import { Fragment } from "react";

import { Button } from "@/components/ui/button";
import { resolveImages } from "@/content/images";
import { eitherLanguage } from "@/lib/extra-page";
import { useLang } from "@/lib/i18n";
import { resolveLink, type LinkContext } from "@/lib/site-links";
import { cn } from "@/lib/utils";

import { Reveal } from "./Reveal";
import { SiteLink } from "./SiteLink";

/** Paragraphs (split at blank lines) and lists (lines that start with "-"). */
function Prose({ text }: { text: string }) {
  return (
    <div className="space-y-5 text-lg leading-8 text-muted-foreground">
      {text
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((paragraph, i) => {
          // Neighbouring lines of the same kind belong together.
          const groups: { list: boolean; lines: string[] }[] = [];
          for (const line of paragraph.split("\n").map((l) => l.trim())) {
            if (!line) continue;
            const list = /^[-•*]\s+/.test(line);
            const last = groups.at(-1);
            const words = list ? line.replace(/^[-•*]\s+/, "") : line;
            if (last?.list === list) last.lines.push(words);
            else groups.push({ list, lines: [words] });
          }
          return (
            <Fragment key={i}>
              {groups.map((g, j) =>
                g.list ? (
                  <ul key={j} className="list-disc space-y-2 pl-6 marker:text-primary">
                    {g.lines.map((line, k) => (
                      <li key={k}>{line}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={j} className="whitespace-pre-line">
                    {g.lines.join("\n")}
                  </p>
                ),
              )}
            </Fragment>
          );
        })}
    </div>
  );
}

function Block({ block, links }: { block: PageBlock; links: LinkContext }) {
  const { tr } = useLang();
  const heading = tr(eitherLanguage(block.heading));
  const body = tr(eitherLanguage(block.body));
  const buttonLabel = tr(eitherLanguage(block.buttonLabel));
  const target = buttonLabel ? resolveLink(block.buttonLink, links) : null;
  const hasText = Boolean(heading || body || target);
  const beside = Boolean(block.image) && hasText && block.layout !== "wide";
  if (!block.image && !hasText) return null;
  return (
    <Reveal
      as="section"
      className={cn(
        beside ? "grid items-center gap-10 lg:grid-cols-2 lg:gap-16" : "mx-auto max-w-3xl",
      )}
    >
      {block.image ? (
        <img
          src={resolveImages(block.image)}
          alt={tr(eitherLanguage(block.imageAlt))}
          loading="lazy"
          className={cn(
            "w-full rounded-2xl object-cover shadow-sm",
            beside ? "aspect-4/3" : "max-h-[36rem]",
            beside && block.layout === "right" && "lg:order-2",
            !beside && hasText && "mb-10",
          )}
        />
      ) : null}
      {hasText ? (
        <div className="min-w-0 break-words">
          {heading ? (
            <h2 className="mb-5 text-3xl font-semibold leading-tight text-balance sm:text-4xl">
              {heading}
            </h2>
          ) : null}
          {body ? <Prose text={body} /> : null}
          {target ? (
            <Button
              asChild
              className="mt-8 h-auto min-h-11 whitespace-normal rounded-full px-6 py-2.5 font-bold"
            >
              <SiteLink target={target}>
                {buttonLabel}
                <ArrowRight aria-hidden="true" />
              </SiteLink>
            </Button>
          ) : null}
        </div>
      ) : null}
    </Reveal>
  );
}

/** The blocks of an extra page, under its banner. */
export function PageBlocks({ blocks, links }: { blocks: PageBlock[]; links: LinkContext }) {
  if (blocks.length === 0) return null;
  return (
    <div className="mx-auto max-w-7xl space-y-16 px-5 py-16 lg:space-y-24 lg:py-24">
      {blocks.map((block, i) => (
        <Block key={i} block={block} links={links} />
      ))}
    </div>
  );
}

/** Shown where there is no page, inside the site's own header and footer. */
export function PageNotFound({ children }: { children: React.ReactNode }) {
  const { tr } = useLang();
  return (
    <div className="mx-auto max-w-xl px-5 py-28 text-center">
      <h1 className="text-3xl font-semibold">
        {tr({ en: "Page not found", sw: "Ukurasa haujapatikana" })}
      </h1>
      <p className="mt-4 text-muted-foreground">
        {tr({
          en: "The page may have moved or been taken down.",
          sw: "Huenda ukurasa umehamishwa au umeondolewa.",
        })}
      </p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
