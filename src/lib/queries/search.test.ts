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
