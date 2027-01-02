// The portal shares the website's build setup. Settings come from the .env at the top of the
// repository, so the website and the portal use the same database when run on your computer.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import path from "node:path";
import { loadEnv } from "vite";

const rootDir = path.resolve(import.meta.dirname, "../..");
for (const [key, value] of Object.entries(loadEnv("development", rootDir, ""))) {
  process.env[key] ??= value;
}
// Keep uploads in the repository's data/uploads, where the website reads them, not under apps/portal.
process.env["UPLOAD_DIR"] ??= path.join(rootDir, "data/uploads");

// Always build for a plain Node server (the VPS and `bun run build:portal` alike).
const nitro = {
  preset: "node-server",
  // Only in the built portal, not in `bun run dev:portal`.
  plugins: [path.join(import.meta.dirname, "src/server/notices.plugin.ts")],
};

export default defineConfig({
  vite: { server: { port: 8081 } },
  nitro,
});
