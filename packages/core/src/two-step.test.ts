import { describe, expect, it } from "vitest";

import { tidyBackupCode } from "./two-step";

describe("tidyBackupCode", () => {
  it.each(["abcde-fgh23", "ABCDE FGH23", " abcdefgh23 ", "abcde–fgh23"])("accepts %s", (typed) => {
    expect(tidyBackupCode(typed)).toBe("abcde-fgh23");
  });

  it("leaves something too short or too long wrong", () => {
    expect(tidyBackupCode("abc")).toBe("abc");
    expect(tidyBackupCode("abcde-fgh234")).toBe("abcde-fgh234");
  });
});
