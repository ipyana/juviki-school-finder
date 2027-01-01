import { createFileRoute } from "@tanstack/react-router";

async function handle({ request }: { request: Request }) {
  const { getAuth } = await import("@/server/auth.server");
  return getAuth().handler(request);
}

/** Better Auth's endpoints: sign in, sign out, session. */
export const Route = createFileRoute("/api/auth/$")({
  server: { handlers: { GET: handle, POST: handle } },
});
