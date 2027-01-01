import { createFileRoute } from "@tanstack/react-router";

/**
 * Serves published gallery photos. Hidden photos are only shown in the staff portal, which has
 * its own copy of this route.
 */
export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const storagePath = params._splat ?? "";
        const [{ findPhoto }, { readUpload }] = await Promise.all([
          import("@juviki/core/content.server"),
          import("@juviki/core/storage.server"),
        ]);
        const photo = await findPhoto(storagePath, { publishedOnly: true });
        if (!photo) return new Response("Not found", { status: 404 });

        let bytes: Buffer;
        try {
          bytes = await readUpload(photo.storagePath);
        } catch {
          return new Response("Not found", { status: 404 });
        }
        return new Response(new Uint8Array(bytes), {
          headers: {
            "content-type": photo.contentType,
            "cache-control": "public, max-age=86400",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
