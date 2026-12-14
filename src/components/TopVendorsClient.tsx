"use client";

import Link from "next/link";
import type { Vendor } from "@/types/vendor";
import { SampleListingTag } from "@/components/vendor/SampleListingTag";
import { useScrollReveal } from "@/hooks/useScrollReveal";

interface VendorCard {
  vendor: Vendor;
  categoryName: string;
}

export function TopVendorsClient({ vendors }: { vendors: VendorCard[] }) {
  const sectionRef = useScrollReveal<HTMLElement>();

  return (
    <section ref={sectionRef} className="bg-cream-soft py-20 md:py-28 border-y border-ink/10">
      <div className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-12 scroll-reveal">
          <p className="text-[0.7rem] uppercase tracking-[0.28em] text-bordeaux mb-3">
            The directory
          </p>
          <h2 className="font-serif-display text-3xl md:text-5xl text-ink leading-tight">
            A look inside the{" "}
            <span className="italic text-bordeaux">directory.</span>
          </h2>
          <span className="block w-10 h-px bg-champagne mt-5 mx-auto" />
          <p className="mt-5 text-sm text-ink-soft max-w-xl mx-auto font-light leading-relaxed">
            Listings marked “Sample listing” are demo profiles, not real businesses.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {vendors.map(({ vendor, categoryName }, i) => (
            <div
              key={vendor.id}
              className="scroll-reveal group bg-cream border border-ink/10 overflow-hidden hover:border-bordeaux transition-colors"
              data-delay={i * 100}
            >
              <div className="h-px bg-champagne/60" />

              <div className="p-6">
                <div className="flex items-start gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif-display text-lg text-ink truncate leading-tight">
                        {vendor.name}
                      </h3>
                    </div>
                    <p className="text-[0.6rem] uppercase tracking-[0.22em] text-ink-soft/70 mt-1">{categoryName}</p>
                  </div>
                </div>

                <SampleListingTag vendor={vendor} className="mb-3" />

                <p className="text-sm text-ink-soft leading-relaxed mb-4 line-clamp-2 font-light">
                  {vendor.description}
                </p>

                <div className="flex items-center gap-3 text-[0.65rem] text-ink-soft/70 mb-4">
                  <span className="flex items-center gap-1">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {vendor.city.name}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {vendor.tags.map((tag) => (
                    <span key={tag} className="text-[0.6rem] uppercase tracking-[0.18em] text-ink-soft bg-cream-soft border border-ink/8 px-2 py-0.5">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="pt-3 border-t border-ink/8 flex items-center justify-between gap-3">
                  <Link
                    href={`/vendors/v/${vendor.id}`}
                    className="text-[0.65rem] uppercase tracking-[0.22em] text-ink-soft hover:text-bordeaux transition-colors editorial-link"
                  >
                    View profile
                  </Link>
                  <Link
                    href={`/vendors/v/${vendor.id}#enquire`}
                    className="text-[0.65rem] uppercase tracking-[0.22em] font-medium text-bordeaux hover:text-ink transition-colors inline-flex items-center gap-1.5"
                  >
                    Enquire
                    <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center scroll-reveal" data-delay="200">
          <Link
            href="/vendors"
            className="btn-arrow inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.24em] font-medium text-ink hover:text-bordeaux transition-colors editorial-link"
          >
            View all vendors
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
