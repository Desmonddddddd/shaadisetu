import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useVendorFilters, applyFilters } from "./useVendorFilters";
import { makeVendor } from "@/test/fixtures";

const replaceMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
  useSearchParams: () => searchParams,
  usePathname: () => "/vendors/mumbai/photography",
}));

beforeEach(() => {
  searchParams = new URLSearchParams();
  replaceMock.mockClear();
});

const photog = [
  makeVendor({ id: "v1", priceRange: "₹2L+" }),
  makeVendor({ id: "v2", priceRange: "₹50K-₹1L" }),
  makeVendor({ id: "v3", priceRange: "₹1L-₹2L" }),
];

describe("applyFilters", () => {
  it("keeps the given order by default", () => {
    const out = applyFilters(photog, { sort: "default" });
    expect(out.map((v) => v.id)).toEqual(["v1", "v2", "v3"]);
  });
  it("sorts by price", () => {
    const out = applyFilters(photog, { sort: "price-asc" });
    expect(out.map((v) => v.id)).toEqual(["v2", "v3", "v1"]);
  });
  it("filters by budget label", () => {
    const out = applyFilters(photog, { sort: "default", budget: "₹2L+" });
    expect(out.map((v) => v.id)).toEqual(["v1"]);
  });
});

describe("useVendorFilters", () => {
  it("reads sort from URL and ignores the removed rating sort", () => {
    searchParams = new URLSearchParams("sort=price-desc");
    expect(renderHook(() => useVendorFilters()).result.current.filters.sort).toBe("price-desc");
    searchParams = new URLSearchParams("sort=rating");
    expect(renderHook(() => useVendorFilters()).result.current.filters.sort).toBe("default");
  });
  it("setFilter calls router.replace with new param", () => {
    const { result } = renderHook(() => useVendorFilters());
    act(() => result.current.setFilter("sort", "price-asc"));
    expect(replaceMock).toHaveBeenCalledWith(expect.stringContaining("sort=price-asc"));
  });
});
