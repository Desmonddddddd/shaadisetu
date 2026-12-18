"use client";
import { useMemo } from "react";
import type { Vendor } from "@/types/vendor";
import { applyFilters, useVendorFilters } from "@/hooks/useVendorFilters";
import { VendorRowCard } from "./VendorRowCard";
import { EmptyVendorsNotice } from "./EmptyVendorsNotice";

export function VendorListingResults({
  vendors,
  isAuthed = false,
  savedVendorIds = [],
  unavailableIds = [],
  cityName,
  categoryName,
}: {
  vendors: Vendor[];
  isAuthed?: boolean;
  savedVendorIds?: string[];
  /** Vendors booked on the selected date; hidden while a date filter is set. */
  unavailableIds?: string[];
  cityName?: string;
  categoryName?: string;
}) {
  const savedSet = useMemo(() => new Set(savedVendorIds), [savedVendorIds]);
  const { filters, clear } = useVendorFilters();
  const unavailableSet = useMemo(() => new Set(unavailableIds), [unavailableIds]);
  const filtered = useMemo(
    () => applyFilters(vendors, filters, unavailableSet),
    [vendors, filters, unavailableSet],
  );

  if (filtered.length === 0) {
    if (vendors.length === 0) {
      return <EmptyVendorsNotice cityName={cityName} categoryName={categoryName} />;
    }
    return (
      <div className="py-16 text-center">
        <p className="text-slate-600 mb-4">No vendors match your filters.</p>
        <button onClick={clear} className="text-shaadi-deep underline">
          Clear filters
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      {filtered.length !== vendors.length && (
        <p className="text-sm text-slate-600">
          Showing {filtered.length} of {vendors.length} vendors
        </p>
      )}
      {filtered.map((v) => (
        <VendorRowCard
          key={v.id}
          vendor={v}
          isAuthed={isAuthed}
          initialSaved={savedSet.has(v.id)}
        />
      ))}
    </div>
  );
}
