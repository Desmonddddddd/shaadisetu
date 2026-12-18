import { describe, it, expect, vi, beforeEach } from "vitest";

const { queryRawUnsafe } = vi.hoisted(() => ({ queryRawUnsafe: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { $queryRawUnsafe: queryRawUnsafe } }));

import { searchVendors, countVendors } from "./search";

beforeEach(() => queryRawUnsafe.mockReset());

describe("searchVendors", () => {
  it("applies an offset and allows more than 100 rows for paging", async () => {
    queryRawUnsafe.mockResolvedValue([]);
    await searchVendors({ limit: 150, offset: 24 });
    const [sql, ...args] = queryRawUnsafe.mock.calls[0];
    expect(sql).toMatch(/LIMIT \$\d+ OFFSET \$\d+/);
    expect(args).toContain(150);
    expect(args).toContain(24);
  });
});

describe("searchVendors privacy", () => {
  it("does not select or return email or moderation state", async () => {
    queryRawUnsafe.mockResolvedValue([
      {
        id: "v1", name: "N", description: "d", cityId: "c", categoryId: "k",
        priceRange: "₹1 Lakh", yearsExperience: 1, tags: "[]", coverImage: null,
        createdAt: new Date(0), updatedAt: new Date(0), cityName: "Patiala", rank: 1,
        email: "secret@vendor.example",
      },
    ]);
    const out = await searchVendors({});
    const [sql] = queryRawUnsafe.mock.calls[0];
    expect(sql).not.toMatch(/v\."email"/);
    expect(JSON.stringify(out)).not.toContain("secret@vendor.example");
  });
});

describe("countVendors", () => {
  it("counts live vendors matching the same filters, ignoring the limit", async () => {
    queryRawUnsafe.mockResolvedValue([{ count: BigInt(90) }]);
    const n = await countVendors({ q: "photo", cityId: "delhi", categoryId: "decor", priceRange: "₹5-15 Lakh" });
    expect(n).toBe(90);
    const [sql, ...args] = queryRawUnsafe.mock.calls[0];
    expect(sql).toMatch(/COUNT\(\*\)/i);
    expect(sql).toContain(`"moderationState" = 'live'`);
    expect(sql).not.toMatch(/LIMIT/);
    expect(args).toEqual(expect.arrayContaining(["photo", "delhi", "decor", "₹5-15 Lakh"]));
  });
});
