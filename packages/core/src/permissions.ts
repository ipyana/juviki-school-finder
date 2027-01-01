import type { Role } from "./db/schema";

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
