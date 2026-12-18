"use client";
import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { z } from "zod";
import type { Vendor } from "@/types/vendor";

export type SortKey = "default" | "price-asc" | "price-desc";

export interface FilterState {
  budget?: string;     // raw label, matched against vendor.priceRange
  date?: string;       // ISO YYYY-MM-DD
  sort: SortKey;
}

const filterSchema = z.object({
  budget: z.string().optional().catch(undefined),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  sort: z.enum(["default", "price-asc", "price-desc"]).catch("default"),
});

const UNIT: Record<string, number> = {
  k: 1000,
  l: 100_000,
  lakh: 100_000,
  cr: 10_000_000,
  crore: 10_000_000,
};

/**
 * Lowest amount in a price label such as "₹2-5 Lakh" (2 lakh), "₹50K-2 Lakh"
 * (50 thousand) or "₹500-5K" (500). A lower bound with no unit takes the unit
 * of the upper bound when that keeps it below the upper bound.
 */
export function parseLow(range: string): number {
  if (/^\s*under/i.test(range)) return 0;
  const m = range.match(/₹\s*([\d.]+)\s*(Crore|Cr|K|Lakh|L)?(?:\s*[-–]\s*([\d.]+)\s*(Crore|Cr|K|Lakh|L)?)?/i);
  if (!m) return 0;
  const low = parseFloat(m[1]);
  const lowUnit = UNIT[(m[2] || "").toLowerCase()];
  if (lowUnit) return low * lowUnit;
  const highUnit = UNIT[(m[4] || "").toLowerCase()];
  if (highUnit && m[3] !== undefined && low * highUnit <= parseFloat(m[3]) * highUnit) {
    return low * highUnit;
  }
  return low;
}

export function applyFilters(
  vendors: Vendor[],
  f: FilterState,
  unavailableIds?: ReadonlySet<string>,
): Vendor[] {
  let out = vendors.slice();
  if (f.budget) out = out.filter((v) => v.priceRange === f.budget);
  // Vendors already booked on the chosen date are not available for it.
  if (f.date && unavailableIds && unavailableIds.size > 0) {
    out = out.filter((v) => !unavailableIds.has(v.id));
  }

  if (f.sort === "price-asc") out.sort((a, b) => parseLow(a.priceRange) - parseLow(b.priceRange));
  if (f.sort === "price-desc") out.sort((a, b) => parseLow(b.priceRange) - parseLow(a.priceRange));
  return out;
}

export function useVendorFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const filters: FilterState = useMemo(() => {
    const raw = {
      budget: params.get("budget") ?? undefined,
      date: params.get("date") ?? undefined,
      sort: params.get("sort") ?? undefined,
    };
    return filterSchema.parse(raw) as FilterState;
  }, [params]);

  const setFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K] | undefined) => {
      const next = new URLSearchParams(params.toString());
      if (value === undefined || value === null || value === "") next.delete(key);
      else next.set(key, String(value));
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    },
    [params, pathname, router],
  );

  const clear = useCallback(() => router.replace(pathname), [pathname, router]);

  return { filters, setFilter, clear };
}
