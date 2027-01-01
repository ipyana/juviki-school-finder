import type { SchoolSlug } from "@juviki/core/schools";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { useLang, type Text } from "@/lib/i18n";
import { cmsContentQuery } from "@/lib/queries";
import { useSchoolScope } from "@/lib/school-scope";

/** The selected school's website content, for the Website pages. */
export function useCms() {
  const { school } = useSchoolScope();
  const { data } = useSuspenseQuery(cmsContentQuery(school));
  return { school, data };
}

/**
 * Runs a save or delete, shows a toast, and refreshes the content lists. Returns true when it
 * worked, so the caller can close its panel.
 */
export function useCmsAction(school: SchoolSlug) {
  const queryClient = useQueryClient();
  const { tr } = useLang();
  return async (action: () => Promise<unknown>, done: Text, failed: Text): Promise<boolean> => {
    try {
      await action();
    } catch (error) {
      console.error(error);
      toast.error(tr(failed));
      return false;
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["staff", "cms", school] }),
      queryClient.invalidateQueries({ queryKey: ["staff", "dashboard"] }),
    ]);
    toast.success(tr(done));
    return true;
  };
}
