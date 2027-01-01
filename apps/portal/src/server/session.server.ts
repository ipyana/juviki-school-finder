import { getRequest } from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";

import { getAuth } from "./auth.server";
import { getDb } from "@juviki/core/db.server";
import { memberships } from "@juviki/core/schema";
import type { Membership } from "@juviki/core/permissions";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  /** Signing in also asks them for a code. */
  twoStepOn: boolean;
  memberships: Membership[];
}

/** The signed-in person for this request and their roles, or null when nobody is signed in. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getAuth().api.getSession({ headers: getRequest().headers });
  if (!session) return null;
  const rows = await getDb()
    .select({ school: memberships.school, role: memberships.role })
    .from(memberships)
    .where(eq(memberships.userId, session.user.id));
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    twoStepOn: session.user.twoFactorEnabled === true,
    memberships: rows,
  };
}

export class AccessDenied extends Error {
  constructor() {
    super("Not allowed");
    this.name = "AccessDenied";
  }
}

/** The signed-in person, or an error when nobody is signed in. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AccessDenied();
  return user;
}
