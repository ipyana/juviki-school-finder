import { createFileRoute } from "@tanstack/react-router";

/** The logo card shown when a link is shared: /share/<school or "group">.jpg */
export const Route = createFileRoute("/share/$file")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const site = params.file.endsWith(".jpg") ? params.file.slice(0, -4) : "";
        const { shareCard, shippedCard } = await import("@/lib/share-card.server");
        let card: Buffer | null;
        let maxAge = 86400;
        try {
          const { loadPublicSchools } = await import("@juviki/core/sites.server");
          card = await shareCard(site, await loadPublicSchools());
        } catch (error) {
          // A preview with the crest is better than none; don't let it be kept for long.
          console.error("Could not draw the share card", error);
          card = shippedCard(site);
          maxAge = 60;
        }
        if (!card) return new Response("Not found", { status: 404 });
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
