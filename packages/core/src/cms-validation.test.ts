import { describe, expect, it } from "vitest";

import {
  parseFeeAmount,
  PHOTO_MAX_BYTES,
  photoValidationError,
  sniffImageType,
} from "./cms-validation";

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

describe("sniffImageType", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
  it("recognises JPEG, PNG and WebP by their first bytes", () => {
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffImageType(bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50))).toBe(
      "image/webp",
    );
  });
  it("refuses anything else, whatever the file claims to be", () => {
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImageType(new TextEncoder().encode("<html><script>"))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});
