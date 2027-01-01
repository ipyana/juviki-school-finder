import { PREVIEW_CONTENT, PREVIEW_READY, type PreviewMessage } from "@juviki/core/preview";
import { PREVIEW_SLUG } from "@juviki/core/site-content/pages";
import { findSchool } from "@juviki/core/schools";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { resolveImages, setPreviewPhotos } from "@/content/images";
import {
  publicGroupContentQuery,
  publicPageQuery,
  publicSchoolContentQuery,
  schoolsQuery,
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
  const router = useRouter();

  useEffect(() => {
    if (window.parent === window) return;
    const portal = new URL(currentPortalUrl()).origin;
    let photoUrls: Record<string, string> = {};
    const forgetPhotos = () => Object.values(photoUrls).forEach((url) => URL.revokeObjectURL(url));

    const show = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== portal || event.source !== window.parent) return;
      if (event.data?.type !== PREVIEW_CONTENT) return;
      const { preview, photos } = event.data;
      forgetPhotos();
      photoUrls = Object.fromEntries(
        Object.entries(photos).map(([url, photo]) => [url, URL.createObjectURL(photo)]),
      );
      setPreviewPhotos(photoUrls);

      // Keep the draft on screen: never replace it with the published content while previewing.
      const keep = { staleTime: Infinity, gcTime: Infinity };
      const scope = preview.site === "group" ? "group" : preview.school.slug;
      if (preview.page) {
        const { queryKey } = publicPageQuery(scope, PREVIEW_SLUG);
        queryClient.setQueryDefaults(queryKey, keep);
        queryClient.setQueryData(queryKey, resolveImages(preview.page));
      }
      for (const page of preview.pages ?? []) {
        const { queryKey } = publicPageQuery(scope, page.slug);
        queryClient.setQueryDefaults(queryKey, keep);
        queryClient.setQueryData(queryKey, resolveImages(page));
      }
      if (preview.site === "group") {
        const { queryKey } = publicGroupContentQuery;
        queryClient.setQueryDefaults(queryKey, keep);
        queryClient.setQueryData(queryKey, preview.content);
        return;
      }
      const { content, school } = preview;
      const { queryKey } = publicSchoolContentQuery(school.slug);
      queryClient.setQueryDefaults(queryKey, keep);
      queryClient.setQueryData(queryKey, {
        ...content,
        photos: resolveImages(content.photos),
        staff: resolveImages(content.staff),
      });

      // A hidden school, or one whose details are being changed: put it among the schools this
      // browser knows, then let the page load again, since it answered "not found" before.
      const known = queryClient.getQueryData(schoolsQuery.queryKey) ?? [];
      const before = findSchool(known, school.slug);
      if (JSON.stringify(before) === JSON.stringify(school)) return;
      queryClient.setQueryDefaults(schoolsQuery.queryKey, keep);
      queryClient.setQueryData(
        schoolsQuery.queryKey,
        before ? known.map((s) => (s === before ? school : s)) : [...known, school],
      );
      void router.invalidate();
    };

    window.addEventListener("message", show);
    const stopWaiting = whenSettled(() =>
      window.parent.postMessage({ type: PREVIEW_READY }, portal),
    );
    return () => {
      stopWaiting();
      window.removeEventListener("message", show);
      forgetPhotos();
    };
  }, [queryClient, router]);

  return null;
}
