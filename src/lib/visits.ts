import { VISIT_GAP_MINUTES } from "@juviki/core/visits";

const KEY = "juviki-visit-";

/** For browsers that refuse to remember anything: at least until the page is left. */
const remembered = new Map<string, number>();

/**
 * Notes that a page of `site` was opened and says whether that starts a new visit. The browser
 * remembers only the time, in its own storage; it is never sent anywhere.
 */
export function startsVisit(site: string, now = Date.now()): boolean {
  let last = remembered.get(site) ?? 0;
  remembered.set(site, now);
  try {
    last = Math.max(last, Number(window.localStorage.getItem(KEY + site)) || 0);
    window.localStorage.setItem(KEY + site, String(now));
  } catch {
    // Storage is switched off.
  }
  // A time in the future means the computer's clock was put right since.
  return last > now || now - last >= VISIT_GAP_MINUTES * 60 * 1000;
}
