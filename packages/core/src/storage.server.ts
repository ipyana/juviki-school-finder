import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/** Where uploaded files live on the server; a Docker volume in production. */
export function uploadRoot(): string {
  // Default: data/uploads at the top of the repository, shared by the website and the portal.
  return path.resolve(
    process.env["UPLOAD_DIR"] ?? path.join(import.meta.dirname, "../../../data/uploads"),
  );
}

/** Resolves a stored path inside the upload folder, refusing anything that escapes it. */
export function resolveUpload(storagePath: string): string {
  const root = uploadRoot();
  const full = path.resolve(root, storagePath);
  if (!full.startsWith(root + path.sep)) throw new Error("Invalid storage path");
  return full;
}

export async function saveUpload(storagePath: string, bytes: Uint8Array): Promise<void> {
  const full = resolveUpload(storagePath);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes, { flag: "wx" });
}

export async function readUpload(storagePath: string): Promise<Buffer> {
  return readFile(resolveUpload(storagePath));
}

export async function removeUpload(storagePath: string): Promise<void> {
  await rm(resolveUpload(storagePath), { force: true });
}
