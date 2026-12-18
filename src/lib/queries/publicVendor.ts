import type { Vendor } from "@/types/vendor";

export function decodeTags(tagsJson: string): string[] {
  try {
    const parsed = JSON.parse(tagsJson);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

interface VendorRowLike {
  id: string;
  name: string;
  description: string;
  cityId: string;
  categoryId: string;
  priceRange: string;
  yearsExperience: number;
  tags: string;
  coverImage: string | null;
  createdAt: Date;
  updatedAt: Date;
  city: { name: string };
}

/**
 * Copies ONLY the public fields from a database row. A whitelist (not a spread),
 * so a column added to the table later, or an extra one a query happens to
 * select, can never reach the browser by accident.
 */
export function toPublicVendor(row: VendorRowLike): Vendor {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    cityId: row.cityId,
    categoryId: row.categoryId,
    priceRange: row.priceRange,
    yearsExperience: row.yearsExperience,
    tags: decodeTags(row.tags),
    coverImage: row.coverImage,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    city: { name: row.city.name },
  };
}
