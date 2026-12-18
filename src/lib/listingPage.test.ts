import { describe, it, expect } from "vitest";
import { PAGE_SIZE, parsePage, limitForPage, hasMore, pageHref } from "./listingPage";

describe("listing pagination helpers", () => {
  it("parses the page param defensively", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("")).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("-3")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("2.7")).toBe(2);
    expect(parsePage("3")).toBe(3);
    expect(parsePage("999999")).toBeLessThanOrEqual(50);
  });

  it("grows the limit one page at a time", () => {
    expect(limitForPage(1)).toBe(PAGE_SIZE);
    expect(limitForPage(3)).toBe(PAGE_SIZE * 3);
  });

  it("knows when more results exist beyond what is shown", () => {
    expect(hasMore(90, 24)).toBe(true);
    expect(hasMore(24, 24)).toBe(false);
    expect(hasMore(0, 0)).toBe(false);
  });

  it("builds a load-more href that keeps filters and bumps the page", () => {
    expect(pageHref("/vendors", { q: "photo", city: "", category: "decor" }, 2)).toBe(
      "/vendors?q=photo&category=decor&page=2",
    );
    expect(pageHref("/search", {}, 2)).toBe("/search?page=2");
  });
});
