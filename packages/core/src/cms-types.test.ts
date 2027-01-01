import { describe, expect, it } from "vitest";

import { mediaPath, mediaUrl, mediaUrlsIn } from "./cms-types";

describe("mediaPath", () => {
  it("undoes mediaUrl, spaces and all", () => {
    const path = "riverside/123-sports day (1).jpg";
    expect(mediaPath(mediaUrl(path))).toBe(path);
  });

  it("is null for anything that isn't an uploaded photo", () => {
    for (const url of ["", "builtin:hero", "https://example.com/media/a.jpg", "/media/%E0%A4%A"]) {
      expect(mediaPath(url)).toBeNull();
    }
  });
});

describe("mediaUrlsIn", () => {
  it("finds photos at any depth, each once", () => {
    const content = {
      logo: "/media/group/logo.png",
      slides: [
        { image: "/media/riverside/a.jpg" },
        { image: "builtin:hero", photo: { kind: "photo", src: "/media/riverside/a.jpg" } },
      ],
      title: { en: "See /media/riverside/b.jpg", sw: "" },
    };
    expect(mediaUrlsIn(content)).toEqual(["/media/group/logo.png", "/media/riverside/a.jpg"]);
  });

  it("finds nothing in empty content", () => {
    expect(mediaUrlsIn(null)).toEqual([]);
    expect(mediaUrlsIn(undefined)).toEqual([]);
  });
});
