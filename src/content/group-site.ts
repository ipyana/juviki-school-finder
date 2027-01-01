/*
 * The main JUVIKI Schools page's content: the built-in version (in @juviki/core) with whatever
 * super admins saved in the portal applied on top.
 */
import { GROUP_DEFAULTS } from "@juviki/core/site-content/group-defaults";
import { applySections, type SiteSections } from "@juviki/core/site-sections";

import { resolveImages } from "./images";

export type { GroupSiteContent } from "@juviki/core/site-content/group-defaults";

export function getGroupSiteContent(sections: SiteSections = {}) {
  return resolveImages(applySections(GROUP_DEFAULTS, sections, "group"));
}

/** Built-in content only, for places that render before the saved content loads. */
export const GROUP_SITE = getGroupSiteContent();
