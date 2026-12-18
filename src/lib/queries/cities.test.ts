import { describe, it, expect, vi } from "vitest";

const findMany = vi.hoisted(() => vi.fn().mockResolvedValue([]));
vi.mock("@/lib/db", () => ({ db: { city: { findMany } } }));

import { getCitiesWithVendors } from "./cities";

describe("getCitiesWithVendors", () => {
  it("only asks for cities that have a live vendor", async () => {
    await getCitiesWithVendors();
    expect(findMany.mock.calls[0][0].where).toEqual({
      vendors: { some: { moderationState: "live" } },
    });
  });
});
