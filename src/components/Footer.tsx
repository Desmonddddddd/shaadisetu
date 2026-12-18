import Link from "next/link";
import CuratedRequestButton from "@/components/CuratedRequestButton";
import { CompanyDetail } from "@/components/CompanyDetail";
import { buildWhatsappUrl } from "@/lib/whatsapp";

const COLUMNS = [
  {
    heading: "Plan",
    links: [
      { label: "All Categories", href: "/categories" },
      { label: "Browse Vendors", href: "/vendors" },
      { label: "Plan With Me", href: "/plan-with-me" },
      { label: "Wedding Functions", href: "/functions" },
      { label: "ShaadiWall", href: "/wall" },
    ],
  },
  {
    heading: "Vendors",
    links: [
      { label: "List Your Business", href: "/vendor/signup" },
      { label: "Vendor Sign In", href: "/vendor/login" },
      { label: "Vendor Dashboard", href: "/vendor/dashboard" },
    ],
  },
  {
    heading: "Couples",
    links: [
      { label: "Create Account", href: "/account/signup" },
      { label: "Sign In", href: "/account/login" },
      { label: "Saved Vendors", href: "/account/saved" },
      { label: "Your Enquiries", href: "/account/enquiries" },
      { label: "Concierge", href: "/plan-with-me" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About Us", href: "/about" },
      {
        label: "Contact on WhatsApp",
        href: buildWhatsappUrl({ context: "Sent from the ShaadiSetu website footer" }),
        external: true,
      },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-ink text-cream/85">
      {/* Champagne hairline */}
      <div className="h-px bg-gradient-to-r from-transparent via-champagne to-transparent" />

      {/* Main grid */}
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Brand block */}
          <div className="md:col-span-4">
            <Link href="/" className="inline-block group">
              <span className="font-serif-display text-4xl tracking-tight text-cream">
                Shaadi<span className="text-champagne">Setu</span>
              </span>
              <span className="block h-px w-0 group-hover:w-full bg-champagne transition-all duration-500" />
            </Link>

            <p className="mt-5 text-sm leading-relaxed text-cream/65 font-light max-w-sm">
              A wedding directory being built for India. Browse by city and
              category, and plan your budget and checklist in one place.
            </p>

            {/* Contact details — filled from src/data/company.ts */}
            <div className="mt-8 space-y-3 text-sm font-light text-cream/70">
              <p><CompanyDetail field="phone" /></p>
              <p><CompanyDetail field="address" /></p>
            </div>
          </div>

          {/* Link columns */}
          <div className="md:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-6">
            {COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-champagne mb-5">
                  {col.heading}
                </h3>
                <ul className="space-y-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {"external" in link ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-light text-cream/65 hover:text-cream transition-colors editorial-link"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          className="text-sm font-light text-cream/65 hover:text-cream transition-colors editorial-link"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Curated-request strip */}
        <div className="mt-14 pt-10 border-t border-cream/10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7">
            <p className="text-[0.7rem] uppercase tracking-[0.24em] text-champagne mb-3">
              Looking for something special?
            </p>
            <h4 className="font-serif-display text-2xl md:text-3xl text-cream leading-tight">
              Can&rsquo;t find what you need?{" "}
              <span className="italic text-champagne">Tell us.</span>
            </h4>
            <p className="mt-2 text-sm text-cream/60 font-light max-w-md">
              Send a note describing what you are looking for.
            </p>
          </div>
          <div className="md:col-span-5 md:justify-self-end">
            <CuratedRequestButton />
          </div>
        </div>
      </div>

      {/* Bottom bar — stacked & centred so everything sits in symmetry. */}
      <div className="border-t border-cream/10">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 py-7 flex flex-col items-center gap-4 text-center">
          <div className="flex items-center gap-x-5 gap-y-2 text-xs text-cream/55 flex-wrap justify-center">
            <Link href="/privacy" className="hover:text-champagne transition-colors">
              Privacy
            </Link>
            <span className="block w-px h-3 bg-cream/15" />
            <Link href="/terms" className="hover:text-champagne transition-colors">
              Terms
            </Link>
            <span className="block w-px h-3 bg-cream/15" />
            <Link href="/refund" className="hover:text-champagne transition-colors">
              Refund Policy
            </Link>
            <span className="block w-px h-3 bg-cream/15" />
            <Link href="/cookies" className="hover:text-champagne transition-colors">
              Cookies
            </Link>
          </div>
          <span className="block w-10 h-px bg-cream/15" />
          <p className="text-xs text-cream/50 font-light tracking-wide">
            &copy; {new Date().getFullYear()} ShaadiSetu — Made with care in India.
          </p>
        </div>
      </div>
    </footer>
  );
}
