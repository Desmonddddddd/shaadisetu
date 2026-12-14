import { isSampleListing } from "@/lib/sample-listing";

export function SampleListingTag({
  vendor,
  className = "",
}: {
  vendor: { id: string };
  className?: string;
}) {
  if (!isSampleListing(vendor)) return null;
  return (
    <span
      className={`inline-block text-[0.55rem] uppercase tracking-[0.2em] px-2 py-0.5 bg-cream/95 text-bordeaux border border-champagne ${className}`}
    >
      Sample listing
    </span>
  );
}
