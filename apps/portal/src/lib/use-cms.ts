import type { SchoolSlug } from "@juviki/core/schools";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { DRAFT_SAVED, SAVE_PROBLEMS } from "@/lib/drafts";
import { useLang, type Text } from "@/lib/i18n";
import { discardDraft, type DraftInfo } from "@/lib/portal.functions";
import { cmsContentQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";

/** The selected school's website content, for the Website pages. */
export function useCms() {
  const { school } = useSchoolScope();
  const { data } = useSuspenseQuery(cmsContentQuery(school));
  return { school, data };
}

type Saved = { problem: keyof typeof SAVE_PROBLEMS | null };

/**
 * Runs a save or delete, shows a toast, and refreshes the content lists. Returns true when it
 * worked, so the caller can close its panel.
 */
export function useCmsAction(school: SchoolSlug | "group") {
  const queryClient = useQueryClient();
  const { tr } = useLang();
  return async (action: () => Promise<Saved>, done: Text, failed: Text): Promise<boolean> => {
    let problem: Saved["problem"];
    try {
      ({ problem } = await action());
    } catch (error) {
      console.error(error);
      toast.error(tr(failed));
      return false;
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["staff", "cms", school] }),
      // An extra page's earlier versions.
      queryClient.invalidateQueries({ queryKey: ["staff", "site", school] }),
      queryClient.invalidateQueries({ queryKey: ["staff", "library"] }),
      queryClient.invalidateQueries({ queryKey: ["staff", "dashboard"] }),
    ]);
    if (problem) {
      toast.error(tr(SAVE_PROBLEMS[problem]), { duration: 12_000 });
      return false;
    }
    toast.success(tr(done));
    return true;
  };
}

export type CmsRun = ReturnType<typeof useCmsAction>;

/** Throws a draft away; true when it worked. */
export function discard(run: CmsRun, scope: SchoolSlug | "group", draft: DraftInfo) {
  return run(
    () =>
      discardDraft({
        data: { scope, kind: draft.kind, key: draft.key, draft_revision: draft.revision },
      }),
    { en: "Draft discarded.", sw: "Rasimu imetupwa." },
    { en: "The draft could not be discarded.", sw: "Rasimu imeshindikana kutupwa." },
  );
}

/** The success message for a save: a draft's, or `published`. */
export const savedMessage = (asDraft: boolean, published: Text) =>
  asDraft ? DRAFT_SAVED : published;
