import type { JsonValue } from "@juviki/core/site-content/fields";
import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { getSectionVersions } from "@/lib/portal.functions";

import type { SiteScopeValue } from "./FieldEditor";

/** The versions of a section (or an extra page) that were on the website before, to open one in the form again. */
export function SectionVersions({
  scope,
  sectionKey,
  onOpen,
}: {
  scope: SiteScopeValue;
  sectionKey: string;
  /** Null is the built-in content. */
  onOpen: (content: JsonValue | null) => void;
}) {
  const { tr } = useLang();
  const [expanded, setExpanded] = useState(false);
  const { data, isPending, isError } = useQuery({
    // Under "site", so publishing refreshes it.
    queryKey: ["staff", "site", scope, "versions", sectionKey],
    queryFn: () => getSectionVersions({ data: { scope, key: sectionKey } }),
    enabled: expanded,
  });

  return (
    <div className="rounded-lg border border-border">
      <button
        type="button"
        className="flex w-full cursor-pointer items-center gap-2 p-3 text-left text-sm font-semibold"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <History className="size-4 text-muted-foreground" aria-hidden="true" />
        {tr({ en: "Earlier versions", sw: "Matoleo ya awali" })}
        <span className="ml-auto text-xs font-normal text-muted-foreground">
          {expanded ? tr({ en: "Hide", sw: "Ficha" }) : tr({ en: "Show", sw: "Onyesha" })}
        </span>
      </button>
      {expanded ? (
        <div className="border-t border-border p-3 text-sm">
          {isError ? (
            <p role="alert">
              {tr({
                en: "The versions could not be loaded.",
                sw: "Matoleo yameshindikana kupakiwa.",
              })}
            </p>
          ) : isPending ? (
            <p className="text-muted-foreground">{tr({ en: "Loading…", sw: "Inapakia…" })}</p>
          ) : data.length === 0 ? (
            <p className="text-muted-foreground">
              {tr({
                en: "None yet. The version on the website now is kept the next time someone publishes changes.",
                sw: "Hakuna bado. Toleo lililopo sasa litahifadhiwa mtu atakapochapisha mabadiliko.",
              })}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.map((v, i) => {
                const who =
                  v.published_by && v.published_at
                    ? `${v.published_by}, ${formatDateTime(v.published_at)}`
                    : tr({
                        en: "Before versions were kept",
                        sw: "Kabla matoleo hayajaanza kuhifadhiwa",
                      });
                return (
                  <li key={v.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0">
                      {who}
                      {v.content === null || i === 0 ? (
                        <span className="block text-xs text-muted-foreground">
                          {[
                            i === 0
                              ? tr({ en: "On the website now", sw: "Kwenye tovuti sasa" })
                              : "",
                            v.content === null
                              ? tr({ en: "Built-in content", sw: "Maudhui ya awali" })
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      ) : null}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onOpen(v.content)}
                      aria-label={`${tr({ en: "Open version", sw: "Fungua toleo" })}: ${who}`}
                    >
                      {tr({ en: "Open", sw: "Fungua" })}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
