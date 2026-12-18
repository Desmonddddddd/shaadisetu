import { describe, it, expect, vi, beforeEach } from "vitest";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { vendor: { findMany } } }));

import { getVendorsForListing } from "./vendors";

beforeEach(() => findMany.mockReset());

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
