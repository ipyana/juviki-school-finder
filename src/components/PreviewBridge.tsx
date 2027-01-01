import {
  PREVIEW_CONTENT,
  PREVIEW_PHOTO,
  PREVIEW_READY,
  type PreviewMessage,
} from "@juviki/core/preview";
import { PREVIEW_SLUG } from "@juviki/core/site-content/pages";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import {
  publicGroupContentQuery,
  publicPageQuery,
  publicSchoolContentQuery,
} from "@/lib/public-content";
import { currentPortalUrl } from "@/lib/site-host";

/**
 * Runs `done` once the page has loaded and React has had a quiet moment to take over all of the
 * server's HTML; changing the content before that makes React throw the page away and redraw it.
 */
function whenSettled(done: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const loaded = () => {
    timer = setTimeout(done, 300);
  };
  if (document.readyState === "complete") loaded();
  else window.addEventListener("load", loaded, { once: true });
  return () => {
    window.removeEventListener("load", loaded);
    clearTimeout(timer);
  };
}

/**
 * Shows a draft when the staff portal opens this page in its preview frame. The content comes
 * from the portal's page in the same browser, and only the portal's address is listened to.
 */
export function PreviewBridge() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (window.parent === window) return;
    const portal = new URL(currentPortalUrl()).origin;
    let photoUrl: string | null = null;

    const show = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== portal || event.source !== window.parent) return;
      if (event.data?.type !== PREVIEW_CONTENT) return;
      const { preview, photo } = event.data;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
      photoUrl = photo ? URL.createObjectURL(photo) : null;

      // Keep the draft on screen: never replace it with the published content while previewing.
      const keep = { staleTime: Infinity, gcTime: Infinity };
      if (preview.page) {
        const { queryKey } = publicPageQuery(preview.site, PREVIEW_SLUG);
        queryClient.setQueryDefaults(queryKey, keep);
        queryClient.setQueryData(queryKey, preview.page);
      }
      if (preview.site === "group") {
        const { queryKey } = publicGroupContentQuery;
        queryClient.setQueryDefaults(queryKey, keep);
        queryClient.setQueryData(queryKey, preview.content);
        return;
      }
      const { queryKey } = publicSchoolContentQuery(preview.site);
      const { content } = preview;
      queryClient.setQueryDefaults(queryKey, keep);
      queryClient.setQueryData(queryKey, {
        ...content,
        photos: content.photos.map((p) =>
          p.url === PREVIEW_PHOTO ? { ...p, url: photoUrl ?? "" } : p,
        ),
        staff: content.staff.map((p) =>
          p.photo_url === PREVIEW_PHOTO ? { ...p, photo_url: photoUrl } : p,
        ),
      });
    };

    window.addEventListener("message", show);
    const stopWaiting = whenSettled(() =>
      window.parent.postMessage({ type: PREVIEW_READY }, portal),
    );
    return () => {
      stopWaiting();
      window.removeEventListener("message", show);
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [queryClient]);

  return null;
}
