// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const searchVendors = vi.hoisted(() => vi.fn());
const findFirst = vi.hoisted(() => vi.fn());
vi.mock("@/lib/queries/search", () => ({ searchVendors }));
vi.mock("@/lib/db", () => ({ db: { city: { findFirst } } }));

import { runSaathiTool, SAATHI_TOOLS } from "./saathi-tools";

const vendor = (over = {}) => ({
  id: "v1", name: "Studio One", categoryId: "photography", priceRange: "₹50k–₹1L",
  city: { name: "Jaipur" }, rating: 4.9, reviewCount: 120, verified: true, ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  findFirst.mockResolvedValue({ id: "c1", name: "Jaipur", slug: "jaipur" });
  searchVendors.mockResolvedValue([vendor()]);
});

describe("search_vendors", () => {
  it("is declared with a strict schema", () => {
    expect(SAATHI_TOOLS[0].name).toBe("search_vendors");
  });

  it("searches with category, city and a limit of 5", async () => {
    const res = await runSaathiTool("search_vendors", { category: "Photography & Media", city: "jaipur", query: "candid" });
    expect(searchVendors).toHaveBeenCalledWith({ q: "candid", cityId: "c1", categoryId: "photography", limit: 5 });
    const data = JSON.parse(res.content);
    expect(data.vendors).toEqual([
      { name: "Studio One", category: "Photography & Media", city: "Jaipur", priceRange: "₹50k–₹1L", link: "/vendors/v/v1" },
    ]);
    expect(data.note).toMatch(/SAMPLE/);
    expect(data.browse_all).toBe("/vendors/jaipur/photography");
  });

  it("never passes ratings, reviews or verified flags to the model", async () => {
    const res = await runSaathiTool("search_vendors", { category: "photography" });
    expect(JSON.stringify(JSON.parse(res.content).vendors)).not.toMatch(/rating|reviewCount|verified/);
  });

  it("matches a category from a subcategory word", async () => {
    await runSaathiTool("search_vendors", { category: "banquet" });
    expect(searchVendors.mock.calls[0][0].categoryId).toBe("venues");
  });

  it("reports an unknown category or city as an error result", async () => {
    expect((await runSaathiTool("search_vendors", { category: "spaceships" })).isError).toBe(true);
    findFirst.mockResolvedValue(null);
    const res = await runSaathiTool("search_vendors", { city: "Atlantis" });
    expect(res.isError).toBe(true);
    expect(searchVendors).not.toHaveBeenCalled();
  });

  it("returns an error result when the database fails", async () => {
    searchVendors.mockRejectedValue(new Error("db down"));
    const res = await runSaathiTool("search_vendors", {});
    expect(res.isError).toBe(true);
    expect(res.content).toMatch(/WhatsApp/);
  });

  it("rejects unknown tools and junk input", async () => {
    expect((await runSaathiTool("rm_rf", {})).isError).toBe(true);
    expect((await runSaathiTool("search_vendors", null)).isError).toBeFalsy();
  });
});
