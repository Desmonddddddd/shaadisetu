import { describe, it, expect } from "vitest";
import { toPublicVendor } from "./publicVendor";

describe("toPublicVendor", () => {
  it("copies only public fields, so email and moderation state never leave the server", () => {
    const row = {
      id: "v9",
      name: "Studio",
      description: "d",
      cityId: "c1",
      categoryId: "photography",
      priceRange: "₹5-15 Lakh",
      yearsExperience: 4,
      tags: '["a","b"]',
      coverImage: null,
      createdAt: new Date(0),
      updatedAt: new Date(0),
      city: { name: "Patiala" },
      // things a careless query could hand us:
      email: "owner@example.com",
      moderationState: "live",
      rating: 4.9,
      reviewCount: 99,
      verified: true,
    };
    const out = toPublicVendor(row);
    expect(out.tags).toEqual(["a", "b"]);
    expect(out.city).toEqual({ name: "Patiala" });
    expect(Object.keys(out)).not.toContain("email");
    expect(Object.keys(out)).not.toContain("moderationState");
    expect(Object.keys(out)).not.toContain("rating");
    expect(Object.keys(out)).not.toContain("verified");
    expect(JSON.stringify(out)).not.toContain("owner@example.com");
  });
});
