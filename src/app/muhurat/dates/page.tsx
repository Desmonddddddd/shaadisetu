import Link from "next/link";
import { FEATURES } from "@/lib/features";
import { MuhuratFinder } from "@/components/muhurat/MuhuratFinder";

export const metadata = {
  title: "Muhurat — Indicative Wedding Dates | ShaadiSetu",
  description:
    "Upcoming indicative dates for vivah, sagai, and griha pravesh with tithi, nakshatra, and paksha. Please confirm every date with your pandit or a current panchang.",
};

export default function MuhuratPage() {
  return (
    <main className="bg-cream text-ink">
      {/* HERO */}
      <section className="relative border-b border-ink/10 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1522413452208-996ff3f3e740?w=2400&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/85 via-ink/55 to-ink/90" />
        <div className="relative max-w-4xl mx-auto px-6 py-16 md:py-24 text-center">
          <div className="flex items-center justify-center gap-3 mb-5 fade-up">
            <span className="block w-12 h-px bg-champagne" />
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.32em] text-champagne">
              Shubh Muhurat
            </p>
            <span className="block w-12 h-px bg-champagne" />
          </div>
          <h1 className="fade-up stagger-1 font-serif-display text-4xl md:text-6xl text-cream leading-[1.05]">
            Auspicious dates.{" "}
            <span className="italic text-champagne">For planning ahead.</span>
          </h1>
          <p className="fade-up stagger-2 mt-5 text-cream/80 max-w-2xl mx-auto font-light text-sm md:text-base">
            Upcoming dates for vivah, sagai, and griha pravesh, each with its
            tithi, nakshatra, and paksha. These are indicative only: please
            confirm with your pandit or a current panchang before you book.
          </p>
          {FEATURES.kundli && (
            <div className="fade-up stagger-3 mt-7 flex items-center justify-center gap-3 text-[0.7rem] uppercase tracking-[0.22em]">
              <Link href="/muhurat/match" className="text-cream/90 hover:text-champagne transition-colors">
                Match Kundlis →
              </Link>
              <span className="text-cream/30">·</span>
              <Link href="/muhurat/reading" className="text-cream/90 hover:text-champagne transition-colors">
                Read your chart →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* FINDER */}
      <section className="py-12 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          <MuhuratFinder />
        </div>
      </section>

      {/* DISCLAIMER */}
      <section className="pb-16 md:pb-24">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <p className="text-[0.7rem] uppercase tracking-[0.18em] text-ink-soft leading-relaxed">
            This list was entered by hand and is not taken from a live panchang.
            Dates in Kharmas or Adhik Maas are generally avoided for weddings.
            For your chart, region, and family tradition, confirm with your
            pandit or a current panchang before fixing the muhurat.
          </p>
        </div>
      </section>
    </main>
  );
}
