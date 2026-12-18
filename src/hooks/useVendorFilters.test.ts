import { describe, it, expect } from "vitest";
import { applyFilters } from "./useVendorFilters";
import type { Vendor } from "@/types/vendor";

const mk = (id: string, priceRange: string): Vendor =>
  ({ id, name: id, priceRange, tags: [], city: { name: "X" } }) as unknown as Vendor;

const vs = [mk("a", "₹2-5 Lakh"), mk("b", "₹50K-2 Lakh"), mk("c", "₹5-15 Lakh")];

describe("applyFilters", () => {
  it("filters by budget", () => {
    expect(applyFilters(vs, { budget: "₹5-15 Lakh", sort: "default" }).map((v) => v.id)).toEqual(["c"]);
  });
  it("sorts by price", () => {
    expect(applyFilters(vs, { sort: "price-asc" }).map((v) => v.id)).toEqual(["b", "a", "c"]);
    expect(applyFilters(vs, { sort: "price-desc" }).map((v) => v.id)).toEqual(["c", "a", "b"]);
  });
  it("removes vendors that are booked on the chosen date", () => {
    const out = applyFilters(vs, { date: "2027-02-14", sort: "default" }, new Set(["a"]));
    expect(out.map((v) => v.id)).toEqual(["b", "c"]);
  });
  it("ignores the date when nothing is booked", () => {
    expect(applyFilters(vs, { date: "2027-02-14", sort: "default" }).length).toBe(3);
  });
});

import { parseLow } from "./useVendorFilters";
describe("parseLow", () => {
  it("reads the lower bound in the right unit", () => {
    expect(parseLow("₹2-5 Lakh")).toBe(200000);
    expect(parseLow("₹50K-1.5 Lakh")).toBe(50000);
    expect(parseLow("₹500-5K")).toBe(500);
    expect(parseLow("₹1000-2000/plate")).toBe(1000);
    expect(parseLow("₹5 Lakh+")).toBe(500000);
    expect(parseLow("Under ₹1 Lakh")).toBe(0);
    expect(parseLow("₹5-15 Lakh")).toBe(500000);
    expect(parseLow("₹1-2 Cr")).toBe(10000000);
    expect(parseLow("₹50 Lakh-1 Cr")).toBe(5000000);
  });
});
