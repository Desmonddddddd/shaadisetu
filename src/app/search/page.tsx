import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { searchVendors, countVendors, getDistinctPriceRanges } from "@/lib/queries/search";
import { parsePage, limitForPage, hasMore, pageHref } from "@/lib/listingPage";
import { ShowMore } from "@/components/vendor/ShowMore";
import { getOptionalUserSession } from "@/lib/auth/session";
import { getSavedVendors } from "@/lib/queries/saved";
import { SearchBar } from "@/components/search/SearchBar";
import { SearchFacets } from "@/components/search/SearchFacets";
import { VendorListingResults } from "@/components/vendor/VendorListingResults";

interface SearchParams {
  q?: string;
  city?: string;
  category?: string;
  price?: string;
  page?: string;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const filters = {
    q: sp.q,
    cityId: sp.city || undefined,
    categoryId: sp.category || undefined,
    priceRange: sp.price || undefined,
  };
  const [vendors, total, cities, categories, priceRanges] = await Promise.all([
    searchVendors({ ...filters, limit: limitForPage(page) }),
    countVendors(filters),
    db.city.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, state: true } }),
    db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    getDistinctPriceRanges(),
  ]);

  const userSess = await getOptionalUserSession();
  const savedVendorIds = userSess
    ? (await getSavedVendors(userSess.userId)).map((s) => s.vendor.id)
    : [];

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-4">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold text-slate-900">
          {sp.q ? `Results for "${sp.q}"` : "All vendors"}
        </h1>
        <Suspense fallback={<div className="h-12" />}>
          <SearchBar key={sp.q ?? ""} initialQuery={sp.q ?? ""} />
        </Suspense>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6">
        <Suspense fallback={<aside className="h-40" />}>
          <SearchFacets
            cities={cities}
            categories={categories}
            priceRanges={priceRanges}
            current={{ city: sp.city, category: sp.category, price: sp.price }}
          />
        </Suspense>
        <div>
          <p className="text-sm text-slate-600 mb-3">
            {total} {total === 1 ? "vendor" : "vendors"} matching
          </p>
          {vendors.length === 0 ? (
            <div className="py-12 text-center text-slate-600">
              No vendors match. Try a different search or{" "}
              <Link
                href={sp.q ? `/search?q=${encodeURIComponent(sp.q)}` : "/search"}
                className="text-shaadi-deep underline"
              >
                clear filters
              </Link>
              .
            </div>
          ) : (
            <VendorListingResults
              vendors={vendors}
              isAuthed={!!userSess}
              savedVendorIds={savedVendorIds}
            />
          )}
          {hasMore(total, vendors.length) && (
            <ShowMore
              href={pageHref(
                "/search",
                { q: sp.q, city: sp.city, category: sp.category, price: sp.price },
                page + 1,
              )}
              shown={vendors.length}
              total={total}
            />
          )}
        </div>
      </div>
    </main>
  );
}
