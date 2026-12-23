import { betterAuth } from "better-auth";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { authOptions } from "./auth-options";
import { getDb } from "./db/index.server";

function createAuth() {
  return betterAuth({ ...authOptions(getDb()), plugins: [tanstackStartCookies()] });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}
