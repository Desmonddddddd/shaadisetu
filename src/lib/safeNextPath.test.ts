import { describe, it, expect } from "vitest";
import { safeNextPath } from "./safeNextPath";

describe("safeNextPath", () => {
  it.each([
    ["/vendor/dashboard/enquiries?x=1#top"],
    ["/account/saved"],
  ])("keeps the on-site path %s", (p) => {
    expect(safeNextPath(p, "/home")).toBe(p);
  });

  it.each([
    ["https://evil.example"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["\\\\evil.example"],
    ["/%5Cevil.example"],
    ["/\t/evil.example"],
    ["/\n/evil.example"],
    ["javascript:alert(1)"],
    ["evil.example"],
    [""],
    [null],
    [undefined],
  ])("falls back for %s", (p) => {
    expect(safeNextPath(p as string | null | undefined, "/home")).toBe("/home");
  });
});
