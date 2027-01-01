import { createFileRoute } from "@tanstack/react-router";

/** The long side of the small copy `?thumb` asks for. */
const THUMBNAIL_SIZE = 480;

/**
 * Serves library photos, used or not, to staff who may edit that site. `?thumb` gives a small copy,
 * so a page full of 5 MB photos still opens on a slow connection.
 */
export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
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
        let contentType = photo.contentType;
        if (new URL(request.url).searchParams.has("thumb")) {
          try {
            const { default: sharp } = await import("sharp");
            bytes = await sharp(bytes)
              .rotate()
              .resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, { fit: "inside", withoutEnlargement: true })
              .webp({ quality: 75 })
              .toBuffer();
            contentType = "image/webp";
          } catch (error) {
            // The photo itself is better than none.
            console.warn("No small copy could be made of a photo", error);
          }
        }
        return new Response(new Uint8Array(bytes), {
          headers: {
            "content-type": contentType,
            "cache-control": "private, max-age=3600",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
