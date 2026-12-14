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

function parseLow(range: string): number {
  const m = range.match(/₹\s*([\d.]+)\s*(K|Lakh|L)?/i);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  const u = (m[2] || "").toLowerCase();
  if (u.startsWith("l")) return n * 100_000;
  if (u === "k") return n * 1000;
  return n;
}

export function applyFilters(vendors: Vendor[], f: FilterState): Vendor[] {
  let out = vendors.slice();
  if (f.budget) out = out.filter((v) => v.priceRange === f.budget);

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
