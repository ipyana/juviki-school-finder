import { createFileRoute } from "@tanstack/react-router";

/** Serves uploaded photos to the portal; hidden photos only to staff who may edit that school. */
export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const [{ findPhoto }, { readUpload }, session, permissions] = await Promise.all([
          import("@juviki/core/content.server"),
          import("@juviki/core/storage.server"),
          import("@/server/session.server"),
          import("@juviki/core/permissions"),
        ]);
        const photo = await findPhoto(params._splat ?? "", { publishedOnly: false });
        if (!photo) return new Response("Not found", { status: 404 });

        const user = await session.getCurrentUser();
        if (!user || !permissions.canEditContent(user.memberships, photo.school)) {
          return new Response("Not found", { status: 404 });
        }

        let bytes: Buffer;
        try {
          bytes = await readUpload(photo.storagePath);
        } catch {
          return new Response("Not found", { status: 404 });
        }
        return new Response(new Uint8Array(bytes), {
          headers: {
            "content-type": photo.contentType,
            "cache-control": "private, max-age=300",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
