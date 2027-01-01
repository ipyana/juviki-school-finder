import {
  admissionsSchools,
  canEditContent,
  canReadAdmissions,
  contentSchools,
  type Membership,
} from "@/server/permissions";

const ALL = ["riverside", "juviki"];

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
