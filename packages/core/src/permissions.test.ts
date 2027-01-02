import {
  activitySchools,
  admissionsSchools,
  canGrant,
  canManageUsers,
  isSuperAdmin,
  removalProblem,
  userAdminSchools,
  canEditContent,
  canReadAdmissions,
  contentSchools,
  visitSites,
  type Membership,
} from "./permissions";

const ALL = ["riverside", "juviki"];

describe("permissions", () => {
  it("shows visits of every site to super admins and of their own school to staff", () => {
    expect(visitSites([{ school: null, role: "super_admin" }], ALL)).toEqual(["group", ...ALL]);
    expect(visitSites([{ school: "juviki", role: "admissions_officer" }], ALL)).toEqual(["juviki"]);
    expect(visitSites([], ALL)).toEqual([]);
  });

  it("lets a super admin do everything in every school", () => {
    const m: Membership[] = [{ school: null, role: "super_admin" }];
    expect(contentSchools(m, ALL)).toEqual(ALL);
    expect(admissionsSchools(m, ALL)).toEqual(ALL);
  });

  it("keeps a school admin inside their own school", () => {
    const m: Membership[] = [{ school: "riverside", role: "school_admin" }];
    expect(canEditContent(m, "riverside")).toBe(true);
    expect(canReadAdmissions(m, "riverside")).toBe(true);
    expect(canEditContent(m, "juviki")).toBe(false);
    expect(canReadAdmissions(m, "juviki")).toBe(false);
  });

  it("keeps children's data from editors and content from admissions officers", () => {
    const editor: Membership[] = [{ school: "juviki", role: "editor" }];
    expect(canEditContent(editor, "juviki")).toBe(true);
    expect(canReadAdmissions(editor, "juviki")).toBe(false);

    const officer: Membership[] = [{ school: "juviki", role: "admissions_officer" }];
    expect(canReadAdmissions(officer, "juviki")).toBe(true);
    expect(canEditContent(officer, "juviki")).toBe(false);
  });

  it("gives a signed-in account with no role nothing", () => {
    expect(contentSchools([], ALL)).toEqual([]);
    expect(admissionsSchools([], ALL)).toEqual([]);
  });
});

describe("managing users", () => {
  const superAdmin: Membership[] = [{ school: null, role: "super_admin" }];
  const riversideAdmin: Membership[] = [{ school: "riverside", role: "school_admin" }];
  const editor: Membership[] = [{ school: "riverside", role: "editor" }];

  it("lets a super admin grant any role, including super admin", () => {
    expect(canGrant(superAdmin, "super_admin", null)).toBe(true);
    expect(canGrant(superAdmin, "school_admin", "juviki")).toBe(true);
    expect(userAdminSchools(superAdmin, ALL)).toEqual(ALL);
  });

  it("keeps a school admin to school roles in their own school", () => {
    expect(canGrant(riversideAdmin, "editor", "riverside")).toBe(true);
    expect(canGrant(riversideAdmin, "school_admin", "riverside")).toBe(true);
    expect(canGrant(riversideAdmin, "editor", "juviki")).toBe(false);
    expect(canGrant(riversideAdmin, "super_admin", null)).toBe(false);
    expect(userAdminSchools(riversideAdmin, ALL)).toEqual(["riverside"]);
  });

  it("refuses everyone else", () => {
    expect(canGrant(editor, "editor", "riverside")).toBe(false);
    expect(canManageUsers(editor, "riverside")).toBe(false);
    expect(isSuperAdmin(editor)).toBe(false);
  });

  it("refuses a role given with the wrong kind of school", () => {
    expect(canGrant(superAdmin, "super_admin", "riverside")).toBe(false);
    expect(canGrant(superAdmin, "editor", null)).toBe(false);
  });
});

describe("removing roles", () => {
  it("never removes your own super admin role or the last super admin", () => {
    expect(removalProblem("me", { userId: "me", role: "super_admin" }, 3)).toBe("own-super-admin");
    expect(removalProblem("me", { userId: "you", role: "super_admin" }, 1)).toBe(
      "last-super-admin",
    );
    expect(removalProblem("me", { userId: "you", role: "super_admin" }, 2)).toBeNull();
    expect(removalProblem("me", { userId: "me", role: "editor" }, 1)).toBeNull();
  });
});

describe("activitySchools", () => {
  it("shows super admins everything, school admins their school, and others nothing", () => {
    const all = ["riverside", "juviki"];
    expect(activitySchools([{ role: "super_admin", school: null }], all)).toBe("all");
    expect(activitySchools([{ role: "school_admin", school: "juviki" }], all)).toEqual(["juviki"]);
    expect(activitySchools([{ role: "editor", school: "juviki" }], all)).toEqual([]);
    expect(activitySchools([{ role: "admissions_officer", school: "juviki" }], all)).toEqual([]);
  });
});
