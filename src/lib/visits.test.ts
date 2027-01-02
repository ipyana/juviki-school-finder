import { startsVisit } from "./visits";

const MINUTE = 60 * 1000;

describe("startsVisit", () => {
  it("counts a site once until half an hour passes without a page", () => {
    const start = Date.now();
    expect(startsVisit("riverside", start)).toBe(true);
    expect(startsVisit("riverside", start + 20 * MINUTE)).toBe(false);
    // Half an hour from the last page, not from the first.
    expect(startsVisit("riverside", start + 45 * MINUTE)).toBe(false);
    expect(startsVisit("riverside", start + 75 * MINUTE)).toBe(true);
  });

  it("counts each site by itself", () => {
    expect(startsVisit("juviki")).toBe(true);
    expect(startsVisit("group")).toBe(true);
    expect(startsVisit("juviki")).toBe(false);
  });
});
