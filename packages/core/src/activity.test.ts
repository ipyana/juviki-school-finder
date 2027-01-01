import { describe, expect, it } from "vitest";

import { listChanges } from "./activity";

describe("listChanges", () => {
  it("lists only what changed, with its path", () => {
    expect(
      listChanges(
        { title: { en: "Hello", sw: "Habari" }, sort: 1 },
        { title: { en: "Welcome", sw: "Habari" }, sort: 1 },
      ),
    ).toEqual([{ path: ["title", "en"], before: "Hello", after: "Welcome" }]);
  });

  it("treats empty and missing as the same", () => {
    expect(listChanges({ a: "", b: null }, { a: null })).toEqual([]);
  });

  it("keeps false and zero, which are real values", () => {
    expect(listChanges({ on: true, n: 5 }, { on: false, n: 0 })).toEqual([
      { path: ["on"], before: "true", after: "false" },
      { path: ["n"], before: "5", after: "0" },
    ]);
  });

  it("reports an item removed from the front of a list as one change", () => {
    const item = (en: string) => ({ title: { en, sw: en } });
    expect(
      listChanges({ items: [item("A"), item("B"), item("C")] }, { items: [item("B"), item("C")] }),
    ).toEqual([{ path: ["items", 0], before: "A · A", after: null }]);
  });

  it("shortens long text", () => {
    const [change] = listChanges({ body: "" }, { body: "x".repeat(2000) });
    expect(change!.after).toHaveLength(501);
  });
});
