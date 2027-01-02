import { SITE_CHECK } from "@juviki/core/schools";
import { createFileRoute } from "@tanstack/react-router";

/**
 * Answers the same on every address that reaches this website. The staff portal opens it at a
 * school's own address to see that the address works before the school starts using it.
 */
export const Route = createFileRoute("/site-check")({
  server: {
    handlers: {
      GET: () =>
        new Response(SITE_CHECK, {
          headers: { "content-type": "text/plain", "cache-control": "no-store" },
        }),
    },
  },
});
