import { db } from "@/lib/db";
import type { Vendor, VendorWithProfile, Package } from "@/types/vendor";
import { decodeTags, toPublicVendor } from "@/lib/queries/publicVendor";

function decodeFeatures(featuresJson: string): string[] {
  return decodeTags(featuresJson);
}

function rowToPackage<T extends { features: string }>(
  row: T,
): Omit<T, "features"> & { features: string[] } {
  return { ...row, features: decodeFeatures(row.features) };
}

export async function getVendorsForListing(params: {
  cityId: string;
  categoryId: string;
}): Promise<Vendor[]> {
  const rows = await db.vendor.findMany({
    where: { cityId: params.cityId, categoryId: params.categoryId, moderationState: "live" },
    orderBy: { name: "asc" },
    include: { city: { select: { name: true } } },
  });
  return rows.map(toPublicVendor);
}

export async function getVendorProfile(id: string): Promise<VendorWithProfile | null> {
  // Hidden or pending vendors have no public profile.
  const row = await db.vendor.findFirst({
    where: { id, moderationState: "live" },
    include: {
      city: { select: { name: true } },
      packages: { orderBy: { price: "asc" } },
      portfolio: true,
      reviews: { orderBy: { date: "desc" } },
      bookedDates: { select: { date: true } },
      stats: true,
    },
  });
  if (!row) return null;
  return {
    ...toPublicVendor(row),
    packages: row.packages.map(rowToPackage) as Package[],
    portfolio: row.portfolio,
    reviews: row.reviews,
    bookedDates: row.bookedDates,
    stats: row.stats,
  };
}

export async function getVendorsByIds(ids: string[]): Promise<Vendor[]> {
  if (ids.length === 0) return [];
  const rows = await db.vendor.findMany({
    where: { id: { in: ids }, moderationState: "live" },
    include: { city: { select: { name: true } } },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v))
    .map(toPublicVendor);
}

export async function getVendorProfilesByIds(ids: string[]): Promise<VendorWithProfile[]> {
  if (ids.length === 0) return [];
  const rows = await db.vendor.findMany({
    where: { id: { in: ids }, moderationState: "live" },
    include: {
      city: { select: { name: true } },
      packages: { orderBy: { price: "asc" } },
      portfolio: true,
      reviews: { orderBy: { date: "desc" } },
      bookedDates: { select: { date: true } },
      stats: true,
    },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r))
    .map((row) => ({
      ...toPublicVendor(row),
      packages: row.packages.map(rowToPackage) as Package[],
      portfolio: row.portfolio,
      reviews: row.reviews,
      bookedDates: row.bookedDates,
      stats: row.stats,
    }));
}

export async function getCategoryVendorCounts(): Promise<Record<string, number>> {
  const grouped = await db.vendor.groupBy({
    by: ["categoryId"],
    where: { moderationState: "live" },
    _count: { _all: true },
  });
  const out: Record<string, number> = {};
  for (const g of grouped) out[g.categoryId] = g._count._all;
  return out;
}
