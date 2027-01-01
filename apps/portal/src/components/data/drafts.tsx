import { PencilLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import type { DraftInfo } from "@/lib/portal.functions";

/** Marks something that has a draft: new, or changes to what is published. */
export function DraftBadge({ live }: { live: boolean }) {
  const { tr } = useLang();
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-primary/60 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-primary">
      <PencilLine className="size-3" aria-hidden="true" />
      {live
        ? tr({ en: "Unpublished changes", sw: "Mabadiliko hayajachapishwa" })
        : tr({ en: "Draft", sw: "Rasimu" })}
    </span>
  );
}

/** Top of an editing form that opened a draft: whose it is, and a way to throw it away. */
export function DraftNotice({
  draft,
  live,
  onDiscard,
  busy,
}: {
  draft: DraftInfo;
  live: boolean;
  onDiscard: () => void;
  busy: boolean;
}) {
  const { tr } = useLang();
  const when = formatDateTime(draft.updated_at);
  const confirmDiscard = () => {
    const question = live
      ? { en: "Discard these unpublished changes?", sw: "Utupe mabadiliko haya?" }
      : { en: "Discard this draft?", sw: "Utupe rasimu hii?" };
    if (window.confirm(tr(question))) onDiscard();
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-primary/60 bg-primary/5 p-3">
      <p className="min-w-0 flex-1 basis-56 text-sm">
        <span className="font-semibold">
          {tr({
            en: `Draft saved by ${draft.updated_by}, ${when}.`,
            sw: `Rasimu ya ${draft.updated_by}, ${when}.`,
          })}
        </span>{" "}
        <span className="text-muted-foreground">
          {live
            ? tr({
                en: "Visitors still see the published version.",
                sw: "Wageni bado wanaona toleo lililochapishwa.",
              })
            : tr({ en: "Visitors can't see it yet.", sw: "Wageni bado hawaioni." })}
        </span>
      </p>
      <Button type="button" variant="outline" size="sm" onClick={confirmDiscard} disabled={busy}>
        {tr({ en: "Discard draft", sw: "Tupa rasimu" })}
      </Button>
    </div>
  );
}
