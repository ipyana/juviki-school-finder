import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => new Request("http://localhost/"),
}));

import { BUILT_IN_SCHOOLS } from "@juviki/core/schools";

import { classifyHost as classify } from "@/lib/site-host";

const classifyHost = (hostname: string) => classify(hostname, BUILT_IN_SCHOOLS);

describe("school subdomains", () => {
  it("opens Riverside on riverside.juvikischools.ac.tz", () => {
    expect(classifyHost("riverside.juvikischools.ac.tz")).toEqual({
      subdomainSchool: "riverside",
      onOwnDomain: true,
    });
  });
  it("opens Juviki on juviki.juvikischools.ac.tz", () => {
    expect(classifyHost("juviki.juvikischools.ac.tz").subdomainSchool).toBe("juviki");
  });
  it("does not know a school visitors can't see", () => {
    expect(classifyHost("mafinga.juvikischools.ac.tz")).toEqual({
      subdomainSchool: null,
      onOwnDomain: true,
    });
  });
  it("shows the school chooser on the main address", () => {
    expect(classifyHost("juvikischools.ac.tz")).toEqual({
      subdomainSchool: null,
      onOwnDomain: true,
    });
    expect(classifyHost("www.juvikischools.ac.tz").subdomainSchool).toBeNull();
  });
  it("keeps schools as in-site pages on preview addresses", () => {
    expect(classifyHost("id-preview--abc.lovable.app")).toEqual({
      subdomainSchool: null,
      onOwnDomain: false,
    });
  });
});
