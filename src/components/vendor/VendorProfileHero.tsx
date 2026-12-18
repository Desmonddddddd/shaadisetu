import type { Vendor } from "@/types/vendor";
import { isSampleListing } from "@/lib/sample-listing";
import { SaveButton } from "@/components/account/SaveButton";
import { resolveCover } from "@/lib/vendorImages";

interface Props {
  vendor: Vendor;
  isAuthed?: boolean;
  initialSaved?: boolean;
}

export function VendorProfileHero({
  vendor,
  isAuthed = false,
  initialSaved = false,
}: Props) {
  const sample = isSampleListing(vendor);
  const cover = resolveCover(vendor, 1600);
  return (
    <header
      className="relative overflow-hidden text-cream p-12 md:p-16 min-h-[340px] flex items-end"
      style={
        cover
          ? {
              backgroundImage: `linear-gradient(rgba(26,26,26,0.55), rgba(26,26,26,0.85)), url("${cover.url}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : {
              backgroundImage: `linear-gradient(135deg, #4a1620 0%, #6b1f2a 60%, #1a1a1a 100%)`,
            }
      }
    >
      <div className="relative flex items-end justify-between gap-6 w-full">
        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.28em] uppercase text-champagne mb-3">
            {sample ? "Sample listing" : "Vendor"}
          </p>
          <h1 className="font-serif-display text-4xl md:text-5xl lg:text-6xl leading-[1.05]">
            {vendor.name}
          </h1>
          <span className="block w-16 h-px bg-champagne mt-4" />
          <p className="text-sm opacity-80 mt-4 tracking-wide">
            {vendor.city.name}
            {!sample && ` · ${vendor.yearsExperience} years`}
          </p>
        </div>
        <div className="shrink-0">
          <SaveButton
            vendorId={vendor.id}
            initialSaved={initialSaved}
            isAuthed={isAuthed}
            variant="pill"
            className="!bg-white/15 !border-white/30 !text-white hover:!bg-white/25"
          />
        </div>
      </div>
    </header>
  );
}
