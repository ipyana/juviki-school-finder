import { createFileRoute } from "@tanstack/react-router";

/**
 * Serves uploaded photos. A photo is served only if it is listed in the gallery; hidden photos
 * only to staff who may edit that school.
 */
export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const storagePath = params._splat ?? "";
        const [{ getDb, schema }, { eq }, { readUpload }, session, permissions] = await Promise.all(
          [
            import("@/server/db/index.server"),
            import("drizzle-orm"),
            import("@/server/storage.server"),
            import("@/server/session.server"),
            import("@/server/permissions"),
          ],
        );
        const [photo] = await getDb()
          .select()
          .from(schema.galleryPhotos)
          .where(eq(schema.galleryPhotos.storagePath, storagePath))
          .limit(1);
        if (!photo) return new Response("Not found", { status: 404 });

        if (!photo.isPublished) {
          const user = await session.getCurrentUser();
          if (!user || !permissions.canEditContent(user.memberships, photo.school)) {
            return new Response("Not found", { status: 404 });
          }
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
            "cache-control": photo.isPublished ? "public, max-age=86400" : "private, no-store",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
