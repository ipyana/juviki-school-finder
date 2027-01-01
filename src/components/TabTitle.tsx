import { useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";

import { useLang, type Text } from "@/lib/i18n";

/**
 * Puts the page's Swahili title in the browser tab for visitors reading in Swahili. The server
 * always sends the English one, which search engines and shared links use. Routes give their title
 * as `tabTitle` in their loader data; an empty Swahili title means the English.
 */
export function TabTitle() {
  const { lang } = useLang();
  const title = useRouterState({
    select: (s) => (s.matches.at(-1)?.loaderData as { tabTitle?: Text } | undefined)?.tabTitle,
  });
  useEffect(() => {
    if (title) document.title = (lang === "sw" && title.sw) || title.en;
  }, [title, lang]);
  return null;
}
