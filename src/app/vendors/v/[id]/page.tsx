import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getVendorProfile } from "@/lib/queries/vendors";
import { getOptionalUserSession } from "@/lib/auth/session";
import { isVendorSaved } from "@/lib/queries/saved";
import { VendorProfileHero } from "@/components/vendor/VendorProfileHero";
import { resolvePortfolio } from "@/lib/vendorImages";
import { VendorPortfolio } from "@/components/vendor/VendorPortfolio";
import { VendorPackages } from "@/components/vendor/VendorPackages";
import { VendorAvailabilityCalendar } from "@/components/vendor/VendorAvailabilityCalendar";
import { VendorEnquiryRail } from "@/components/vendor/VendorEnquiryRail";
import { isSampleListing } from "@/lib/sample-listing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const vendor = await getVendorProfile(id);
  if (!vendor) return { title: "Vendor — ShaadiSetu" };
  return {
    title: `${vendor.name} — ShaadiSetu`,
    description: vendor.description.slice(0, 160),
  };
}

export default async function VendorProfile({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const vendor = await getVendorProfile(id);
  if (!vendor) notFound();

  const userSess = await getOptionalUserSession();
  const initialSaved = userSess ? await isVendorSaved(userSess.userId, vendor.id) : false;

  const bookedDates = vendor.bookedDates.map((b) => b.date);

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
      <div className="space-y-8 min-w-0">
        <VendorProfileHero
          vendor={vendor}
          isAuthed={!!userSess}
          initialSaved={initialSaved}
        />
        {isSampleListing(vendor) && (
          <p className="border border-champagne bg-cream-soft p-4 text-sm text-ink-soft">
            This is a sample listing that shows what a vendor profile looks like.
            It is not a real business, and its photos, prices and dates are made up.
          </p>
        )}
        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-2">About</h2>
          <p className="text-slate-700">{vendor.description}</p>
        </section>
        <VendorPortfolio images={resolvePortfolio(vendor, vendor.portfolio)} />
        <VendorPackages packages={vendor.packages} />
        <VendorAvailabilityCalendar bookedDates={bookedDates} />
      </div>
      <VendorEnquiryRail vendor={vendor} />
    </main>
  );
}
