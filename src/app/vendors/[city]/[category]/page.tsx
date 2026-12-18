import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getVendorsForListing } from "@/lib/queries/vendors";
import { getOptionalUserSession } from "@/lib/auth/session";
import { getSavedVendors } from "@/lib/queries/saved";
import { VendorListingFilters } from "@/components/vendor/VendorListingFilters";
import { VendorListingResults } from "@/components/vendor/VendorListingResults";

interface Params {
  city: string;
  category: string;
}

export default async function VendorListing({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { city, category } = await params;
  const { date } = await searchParams;
  const cityRow = await db.city.findUnique({ where: { slug: city } });
  const categoryRow = await db.category.findUnique({ where: { id: category } });
  if (!cityRow || !categoryRow) notFound();

  const vendors = await getVendorsForListing({
    cityId: cityRow.id,
    categoryId: categoryRow.id,
  });

  // Vendors already booked on the chosen date, so the Date filter really filters.
  const validDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
  const unavailableIds = validDate
    ? (
        await db.bookedDate.findMany({
          where: { date: validDate, vendorId: { in: vendors.map((v) => v.id) } },
          select: { vendorId: true },
        })
      ).map((b) => b.vendorId)
    : [];
  const priceRanges = Array.from(new Set(vendors.map((v) => v.priceRange))).sort();

  const userSess = await getOptionalUserSession();
  const savedVendorIds = userSess
    ? (await getSavedVendors(userSess.userId)).map((s) => s.vendor.id)
    : [];

  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <header className="mb-3">
        <h1 className="text-2xl font-semibold text-slate-900">
          {categoryRow.name} in {cityRow.name}
        </h1>
        <p className="text-sm text-slate-600">
          {vendors.length === 0 ? "No vendors listed yet" : `${vendors.length} ${vendors.length === 1 ? "vendor" : "vendors"}`}
        </p>
      </header>

      <VendorListingFilters
        cityName={cityRow.name}
        categoryName={categoryRow.name}
        budgetOptions={priceRanges}
      />
      <VendorListingResults
        vendors={vendors}
        isAuthed={!!userSess}
        savedVendorIds={savedVendorIds}
        unavailableIds={unavailableIds}
        cityName={cityRow.name}
        categoryName={categoryRow.name}
      />
    </main>
  );
}
