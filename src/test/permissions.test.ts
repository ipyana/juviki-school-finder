import {
  admissionsSchools,
  canEditContent,
  canReadAdmissions,
  contentSchools,
  type Membership,
} from "@/server/permissions";

const ALL = ["riverside", "makambako"];

describe("permissions", () => {
  it("lets a super admin do everything in every school", () => {
    const m: Membership[] = [{ school: null, role: "super_admin" }];
    expect(contentSchools(m, ALL)).toEqual(ALL);
    expect(admissionsSchools(m, ALL)).toEqual(ALL);
  });

  it("keeps a school admin inside their own school", () => {
    const m: Membership[] = [{ school: "riverside", role: "school_admin" }];
    expect(canEditContent(m, "riverside")).toBe(true);
    expect(canReadAdmissions(m, "riverside")).toBe(true);
    expect(canEditContent(m, "makambako")).toBe(false);
    expect(canReadAdmissions(m, "makambako")).toBe(false);
  });

  it("keeps children's data from editors and content from admissions officers", () => {
    const editor: Membership[] = [{ school: "makambako", role: "editor" }];
    expect(canEditContent(editor, "makambako")).toBe(true);
    expect(canReadAdmissions(editor, "makambako")).toBe(false);

    const officer: Membership[] = [{ school: "makambako", role: "admissions_officer" }];
    expect(canReadAdmissions(officer, "makambako")).toBe(true);
    expect(canEditContent(officer, "makambako")).toBe(false);
  });

  it("gives a signed-in account with no role nothing", () => {
    expect(contentSchools([], ALL)).toEqual([]);
    expect(admissionsSchools([], ALL)).toEqual([]);
  });
});
