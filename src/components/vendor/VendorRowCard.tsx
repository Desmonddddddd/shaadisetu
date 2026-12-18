"use client";
import Link from "next/link";
import type { Vendor } from "@/types/vendor";
import { useCompare } from "@/context/CompareContext";
import { SampleListingTag } from "@/components/vendor/SampleListingTag";
import { SaveButton } from "@/components/account/SaveButton";
import { resolveCover } from "@/lib/vendorImages";

interface Props {
  vendor: Vendor;
  isAuthed?: boolean;
  initialSaved?: boolean;
}

export function VendorRowCard({ vendor, isAuthed = false, initialSaved = false }: Props) {
  const { has, add, remove } = useCompare();
  const inCompare = has(vendor.id);
  const cover = resolveCover(vendor, 240);

  return (
    <article className="editorial-card grid grid-cols-[110px_1fr_auto] gap-5 p-5">
      <Link href={`/vendors/v/${vendor.id}`} className="block">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover.url}
            alt={cover.alt}
            width={110}
            height={110}
            loading="lazy"
            decoding="async"
            className="w-[110px] h-[110px] object-cover"
          />
        ) : (
          <div
            className="w-[110px] h-[110px] bg-gradient-to-br from-cream-soft to-blush"
            aria-hidden
          />
        )}
      </Link>

      <div className="min-w-0 flex flex-col justify-center">
        <Link href={`/vendors/v/${vendor.id}`}>
          <h3 className="font-serif-display text-xl text-ink hover:text-bordeaux transition-colors truncate">
            {vendor.name}
          </h3>
        </Link>
        <span className="block w-6 h-px bg-champagne my-2" />
        <p className="text-[0.7rem] uppercase tracking-[0.18em] text-ink-soft/70 truncate">
          {vendor.tags.join(" · ")}
        </p>
        <p className="text-sm text-ink-soft mt-2 flex items-center gap-3">
          <span className="font-medium">{vendor.priceRange}</span>
          <SampleListingTag vendor={vendor} />
        </p>
      </div>

      <div className="flex flex-col items-end gap-2">
        <SaveButton
          vendorId={vendor.id}
          initialSaved={initialSaved}
          isAuthed={isAuthed}
          variant="icon"
        />
        <button
          type="button"
          onClick={() => (inCompare ? remove(vendor.id) : add({ id: vendor.id, name: vendor.name }))}
          aria-pressed={inCompare}
          className={`text-[0.65rem] uppercase tracking-[0.18em] px-3 py-1.5 border transition-colors ${
            inCompare
              ? "bg-ink text-cream border-ink"
              : "border-ink/20 text-ink-soft hover:border-bordeaux hover:text-bordeaux"
          }`}
        >
          {inCompare ? "✓ Compare" : "Compare"}
        </button>
      </div>
    </article>
  );
}
