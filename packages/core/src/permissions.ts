import type { Role } from "./roles";

export interface Membership {
  school: string | null;
  role: Role;
}

const isSuper = (m: Membership) => m.role === "super_admin";

/** May this person edit the website content of `school`? */
export function canEditContent(memberships: Membership[], school: string): boolean {
  return memberships.some(
    (m) =>
      isSuper(m) || (m.school === school && (m.role === "school_admin" || m.role === "editor")),
  );
}

/** May this person read the enquiries and applications sent to `school`? */
export function canReadAdmissions(memberships: Membership[], school: string): boolean {
  return memberships.some(
    (m) =>
      isSuper(m) ||
      (m.school === school && (m.role === "school_admin" || m.role === "admissions_officer")),
  );
}

/** The schools whose admissions this person may read, out of `allSchools`. */
export function admissionsSchools(memberships: Membership[], allSchools: string[]): string[] {
  return allSchools.filter((school) => canReadAdmissions(memberships, school));
}

/** The schools whose website this person may edit, out of `allSchools`. */
export function contentSchools(memberships: Membership[], allSchools: string[]): string[] {
  return allSchools.filter((school) => canEditContent(memberships, school));
}

/**
 * The sites whose visits this person may see: every one for super admins, the main site ("group")
 * too; for everyone else the schools they have any role at.
 */
export function visitSites(memberships: Membership[], allSchools: string[]): string[] {
  if (isSuperAdmin(memberships)) return ["group", ...allSchools];
  return allSchools.filter((school) => memberships.some((m) => m.school === school));
}

export function isSuperAdmin(memberships: Membership[]): boolean {
  return memberships.some(isSuper);
}

/** May this person invite staff to `school` and change their roles there? */
export function canManageUsers(memberships: Membership[], school: string): boolean {
  return memberships.some((m) => isSuper(m) || (m.school === school && m.role === "school_admin"));
}

/** The schools whose staff this person may manage, out of `allSchools`. */
export function userAdminSchools(memberships: Membership[], allSchools: string[]): string[] {
  return allSchools.filter((school) => canManageUsers(memberships, school));
}

/**
 * Whose changes this person may see in the activity log: everything for super admins ("all"),
 * their own schools for school admins, and nothing (an empty list) for everyone else.
 */
export function activitySchools(memberships: Membership[], allSchools: string[]): "all" | string[] {
  return isSuperAdmin(memberships) ? "all" : userAdminSchools(memberships, allSchools);
}

/**
 * May this person give (or take away) `role` at `school`? Only super admins grant super admin
 * (which has no school); school admins grant the three school roles in their own school.
 */
export function canGrant(memberships: Membership[], role: Role, school: string | null): boolean {
  if (role === "super_admin") return school === null && isSuperAdmin(memberships);
  return school !== null && canManageUsers(memberships, school);
}

/**
 * Why a role can't be taken away, or null when it can. Stops people locking everyone out: the
 * last super admin stays, and nobody removes their own super admin role.
 */
export function removalProblem(
  actorId: string,
  target: { userId: string; role: Role },
  superAdminCount: number,
): "own-super-admin" | "last-super-admin" | null {
  if (target.role !== "super_admin") return null;
  if (target.userId === actorId) return "own-super-admin";
  if (superAdminCount <= 1) return "last-super-admin";
  return null;
}
