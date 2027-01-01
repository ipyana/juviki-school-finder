import { authOptions } from "@juviki/core/auth-options";
import { getDb } from "@juviki/core/db.server";
import { betterAuth } from "better-auth";
import { tanstackStartCookies } from "better-auth/tanstack-start";

function createAuth() {
  return betterAuth({ ...authOptions(getDb()), plugins: [tanstackStartCookies()] });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}
