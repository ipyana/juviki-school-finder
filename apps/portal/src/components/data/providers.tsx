/* What the pages under Providers (email, SMS) have in common. */
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { useLang, type Text } from "@/lib/i18n";

const PROBLEMS: Record<string, Text> = {
  "not-found": {
    en: "This provider has been removed by someone else.",
    sw: "Mtoa huduma huyu ameondolewa na mtu mwingine.",
  },
  active: {
    en: "This provider is in use. Switch to another one first.",
    sw: "Mtoa huduma huyu anatumika. Hamia kwa mwingine kwanza.",
  },
};
const FAILED: Text = {
  en: "That could not be saved. Check the details and try again.",
  sw: "Imeshindikana kuhifadhi. Hakiki taarifa na ujaribu tena.",
};

/** Saving, switching and removing providers. `secretNeeded` asks for the password or key. */
export function useProviderChanges(secretNeeded: Text) {
  const { tr } = useLang();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["staff"] });

  /** Runs a change and says how it went; true when it worked. */
  async function change(run: () => Promise<{ problem: string | null }>, done: Text) {
    setBusy(true);
    let ok = false;
    try {
      const { problem } = await run();
      await refresh();
      if (problem === "password-needed") toast.error(tr(secretNeeded));
      else if (problem) toast.error(tr(PROBLEMS[problem] ?? FAILED));
      else {
        ok = true;
        toast.success(tr(done));
      }
    } catch (error) {
      console.error(error);
      toast.error(tr(FAILED));
    }
    setBusy(false);
    return ok;
  }

  return { busy, setBusy, refresh, change };
}

/** How the last message went, if any. */
export function ProviderHealth({
  provider: p,
  failed,
}: {
  provider: { last_sent_at: string | null; last_failed_at: string | null };
  failed: Text;
}) {
  const { tr } = useLang();
  if (p.last_failed_at && (!p.last_sent_at || p.last_failed_at > p.last_sent_at))
    return (
      <span className="text-sm font-semibold text-destructive">
        {tr(failed)}
        <span className="block text-xs font-normal">{formatDateTime(p.last_failed_at)}</span>
      </span>
    );
  if (p.last_sent_at)
    return (
      <span className="text-sm">
        {tr({ en: "Working", sw: "Inafanya kazi" })}
        <span className="block text-xs text-muted-foreground">
          {formatDateTime(p.last_sent_at)}
        </span>
      </span>
    );
  return (
    <span className="text-sm text-muted-foreground">
      {tr({ en: "Not tested yet", sw: "Bado haijajaribiwa" })}
    </span>
  );
}

/** "In use", or the button that switches to this provider. */
export function UseProvider({
  active,
  onUse,
  disabled,
}: {
  active: boolean;
  onUse: () => void;
  disabled: boolean;
}) {
  const { tr } = useLang();
  return active ? (
    <span className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
      {tr({ en: "In use", sw: "Inatumika" })}
    </span>
  ) : (
    <Button variant="outline" size="sm" onClick={onUse} disabled={disabled}>
      {tr({ en: "Use this one", sw: "Tumia huyu" })}
    </Button>
  );
}
