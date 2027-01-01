import { createFileRoute } from "@tanstack/react-router";

import { getSchool } from "@/lib/schools";

/** The logo card shown when a link is shared: /share/<school or "group">.jpg */
export const Route = createFileRoute("/share/$file")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const name = params.file.endsWith(".jpg") ? params.file.slice(0, -4) : "";
        const site = name === "group" ? name : getSchool(name)?.slug;
        if (!site) return new Response("Not found", { status: 404 });

        const { builtInCard, shareCard } = await import("@/lib/share-card.server");
        let card: Buffer;
        let maxAge = 86400;
        try {
          card = await shareCard(site);
        } catch (error) {
          // A preview with the crest is better than none; don't let it be kept for long.
          console.error("Could not draw the share card", error);
          card = builtInCard(site);
          maxAge = 60;
        }
        return new Response(new Uint8Array(card), {
          headers: {
            "content-type": "image/jpeg",
            "cache-control": `public, max-age=${maxAge}`,
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
