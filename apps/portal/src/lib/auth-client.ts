import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/** Sign in and out from the browser; the session itself is a secure cookie set by the server. */
export const authClient = createAuthClient({ plugins: [twoFactorClient()] });
