import { describe, expect, it } from "vitest";

import { parseFeeAmount, PHOTO_MAX_BYTES, photoValidationError } from "@/lib/cms-validation";

describe("CMS validation", () => {
  it("accepts JPEG, PNG and WebP photos", () => {
    expect(photoValidationError({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(photoValidationError({ type: "image/png", size: 1000 })).toBeNull();
    expect(photoValidationError({ type: "image/webp", size: 1000 })).toBeNull();
  });

  it("rejects photo files over 5 MB", () => {
    expect(photoValidationError({ type: "image/jpeg", size: PHOTO_MAX_BYTES + 1 })).toBe("size");
    expect(photoValidationError({ type: "image/jpeg", size: PHOTO_MAX_BYTES })).toBeNull();
  });

  it("rejects unsupported photo file types", () => {
    expect(photoValidationError({ type: "image/gif", size: 1000 })).toBe("type");
  });

  it("allows a zero fee but rejects negative or non-numeric fees", () => {
    expect(parseFeeAmount("0")).toBe(0);
    expect(parseFeeAmount("250000")).toBe(250000);
    expect(parseFeeAmount("-1")).toBeNull();
    expect(parseFeeAmount("not-a-number")).toBeNull();
  });
});
