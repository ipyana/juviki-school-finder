import { describe, expect, it } from "vitest";

import { legacySchoolRedirect } from "@/lib/legacy-redirect";

describe("legacy Makambako redirects", () => {
  it("redirects the old school path and its subpages", () => {
    expect(legacySchoolRedirect(new URL("http://juvikischools.ac.tz/makambako"))).toBe("/juviki");
    expect(
      legacySchoolRedirect(new URL("http://www.juvikischools.ac.tz/makambako/apply?x=1")),
    ).toBe("/juviki/apply?x=1");
  });

  it("redirects the old Makambako subdomain to the Juviki subdomain", () => {
    expect(legacySchoolRedirect(new URL("https://makambako.juvikischools.ac.tz/"))).toBe(
      "https://juviki.juvikischools.ac.tz/juviki",
    );
    expect(
      legacySchoolRedirect(new URL("https://makambako.juvikischools.ac.tz/makambako/about")),
    ).toBe("https://juviki.juvikischools.ac.tz/juviki/about");
  });

  it("leaves current routes alone", () => {
    expect(legacySchoolRedirect(new URL("https://juvikischools.ac.tz/"))).toBeNull();
    expect(legacySchoolRedirect(new URL("https://juviki.juvikischools.ac.tz/juviki"))).toBeNull();
    expect(legacySchoolRedirect(new URL("https://riverside.juvikischools.ac.tz/makambako"))).toBe(
      "/juviki",
    );
  });
});
