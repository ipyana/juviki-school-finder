import { describe, expect, it } from "vitest";
import { getSchool } from "@/lib/schools";

describe("school contact numbers", () => {
  it("uses the Mbeya number for Riverside", () => {
    expect(getSchool("riverside")?.phone).toBe("+255765408208");
  });
  it("uses the Makambako number for Juviki", () => {
    expect(getSchool("makambako")?.phone).toBe("+255655408208");
  });
});
