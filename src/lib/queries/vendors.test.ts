import { describe, it, expect, vi, beforeEach } from "vitest";

const { findMany, findFirst, groupBy } = vi.hoisted(() => ({
  findMany: vi.fn(),
  findFirst: vi.fn(),
  groupBy: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db: { vendor: { findMany, findFirst, groupBy } } }));

import {
  getVendorsForListing,
  getVendorProfile,
  getVendorsByIds,
  getVendorProfilesByIds,
  getCategoryVendorCounts,
} from "./vendors";

beforeEach(() => {
  findMany.mockReset();
  findFirst.mockReset();
  groupBy.mockReset();
});

const baseRow = {
  id: "v1",
  name: "N",
  description: "d",
  cityId: "c",
  categoryId: "k",
  priceRange: "₹1 Lakh",
  yearsExperience: 1,
  tags: "[]",
  coverImage: null,
  createdAt: new Date(0),
  updatedAt: new Date(0),
  city: { name: "Patiala" },
  email: "secret@vendor.example",
  moderationState: "live",
  packages: [],
  portfolio: [],
  reviews: [],
  bookedDates: [],
  stats: null,
};

describe("moderation and public fields", () => {
  it("profile lookup requires a live vendor and returns no email", async () => {
    findFirst.mockResolvedValue(baseRow);
    const out = await getVendorProfile("v1");
    expect(findFirst.mock.calls[0][0].where).toEqual({ id: "v1", moderationState: "live" });
    expect(JSON.stringify(out)).not.toContain("secret@vendor.example");
    expect(out).not.toHaveProperty("email");
  });

  it("profile of a hidden vendor is null", async () => {
    findFirst.mockResolvedValue(null);
    expect(await getVendorProfile("hidden")).toBeNull();
  });

  it("compare and id lookups only return live vendors", async () => {
    findMany.mockResolvedValue([baseRow]);
    const a = await getVendorsByIds(["v1"]);
    const b = await getVendorProfilesByIds(["v1"]);
    expect(findMany.mock.calls[0][0].where).toEqual({ id: { in: ["v1"] }, moderationState: "live" });
    expect(findMany.mock.calls[1][0].where).toEqual({ id: { in: ["v1"] }, moderationState: "live" });
    expect(JSON.stringify([a, b])).not.toContain("secret@vendor.example");
  });

  it("category counts only count live vendors", async () => {
    groupBy.mockResolvedValue([]);
    await getCategoryVendorCounts();
    expect(groupBy.mock.calls[0][0].where).toEqual({ moderationState: "live" });
  });

  it("listing results carry no email", async () => {
    findMany.mockResolvedValue([baseRow]);
    const out = await getVendorsForListing({ cityId: "c", categoryId: "k" });
    expect(JSON.stringify(out)).not.toContain("secret@vendor.example");
  });
});

describe("getVendorsForListing", () => {
  it("only lists live vendors (pending or rejected must not appear)", async () => {
    findMany.mockResolvedValue([]);
    await getVendorsForListing({ cityId: "c", categoryId: "k" });
    expect(findMany.mock.calls[0][0].where).toMatchObject({
      cityId: "c",
      categoryId: "k",
      moderationState: "live",
    });
  });
});
