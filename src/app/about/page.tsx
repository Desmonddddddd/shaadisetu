import Link from "next/link";
import { RevealOnScroll } from "@/components/editorial/RevealOnScroll";
import { SectionDivider } from "@/components/editorial/SectionDivider";
import { CompanyDetail } from "@/components/CompanyDetail";

export const metadata = {
  title: "About Us — ShaadiSetu",
  description:
    "ShaadiSetu is a wedding directory and planning toolkit for India, founded by Atishey Jain in Chandigarh.",
};

export default function AboutPage() {
  return (
    <main className="bg-cream text-ink">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1525772764200-be829a350797?w=2400&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/75 via-ink/55 to-ink/85" />
        <div className="relative max-w-5xl mx-auto px-6 py-32 md:py-44 text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <span className="block w-12 h-px bg-champagne" />
            <p className="text-[0.7rem] font-semibold uppercase tracking-[0.32em] text-champagne">
              About
            </p>
            <span className="block w-12 h-px bg-champagne" />
          </div>
          <h1 className="font-serif-display text-5xl md:text-7xl text-cream leading-[1.05]">
            A wedding deserves more
            <br />
            <span className="italic text-champagne">than a search bar.</span>
          </h1>
          <p className="mt-8 text-base md:text-lg text-cream/80 max-w-2xl mx-auto leading-relaxed font-light">
            ShaadiSetu is a wedding directory and planning toolkit for India,
            built to bring vendors, budgets and checklists into one place.
          </p>
        </div>
      </section>

      {/* PREMISE */}
      <section className="py-24 md:py-32">
        <div className="max-w-3xl mx-auto px-6">
          <RevealOnScroll>
            <p className="eyebrow text-center block">
              <span className="eyebrow-num">01</span>The Premise
            </p>
            <h2 className="font-serif-display text-4xl md:text-5xl text-ink mt-4 text-center leading-tight">
              Planning an Indian wedding is{" "}
              <span className="italic text-bordeaux">a lot to hold.</span>
            </h2>
            <SectionDivider className="mt-8" />
            <div className="mt-12 space-y-6 text-ink-soft text-lg leading-relaxed font-light">
              <p>
                Many couples plan through WhatsApp forwards, cousin
                recommendations and late-night Instagram messages. It works,
                but it is easy to lose track of who you spoke to and what was
                promised.
              </p>
              <p>
                ShaadiSetu aims to give you one place to browse vendors, send
                enquiries, compare options, and keep a budget and checklist.
              </p>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* FOUNDER */}
      <section className="bg-ink text-cream py-20 md:py-28">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <RevealOnScroll>
            <p className="eyebrow text-champagne">
              <span className="eyebrow-num text-champagne-soft">02</span>The Founder
            </p>
            <p className="font-serif-display text-3xl md:text-4xl mt-4">Atishey Jain</p>
            <span className="block w-12 h-px bg-champagne mt-4 mx-auto" />
            <p className="mt-6 text-cream/80 font-light leading-relaxed">
              Atishey Jain founded ShaadiSetu in Chandigarh.
            </p>
          </RevealOnScroll>
        </div>
      </section>

      {/* WHAT IS HERE TODAY */}
      <section className="py-24 md:py-32">
        <div className="max-w-5xl mx-auto px-6">
          <RevealOnScroll>
            <div className="text-center">
              <p className="eyebrow"><span className="eyebrow-num">03</span>Today</p>
              <h2 className="font-serif-display text-4xl md:text-5xl text-ink mt-4 leading-tight">
                What you can do here.
              </h2>
              <SectionDivider className="mt-8" />
            </div>
          </RevealOnScroll>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              ["Browse the directory.", "Filter vendors by city and category, save the ones you like and compare them side by side."],
              ["Send enquiries.", "Use the enquiry form on a vendor profile. Listings marked Sample listing are demo profiles, not real businesses."],
              ["Plan the money.", "Use the budget planner and the checklist, both saved in your browser."],
              ["Pick a date.", "Browse indicative auspicious dates. Confirm any muhurat with your family jyotish."],
            ].map(([title, copy], i) => (
              <RevealOnScroll key={title} delay={i * 60}>
                <div className="editorial-card p-8 h-full">
                  <p className="font-serif-display text-2xl text-ink leading-tight">{title}</p>
                  <span className="block w-8 h-px bg-champagne my-4" />
                  <p className="text-ink-soft leading-relaxed font-light">{copy}</p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 md:py-32 bg-cream-soft">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <RevealOnScroll>
            <h2 className="font-serif-display text-4xl md:text-6xl text-ink leading-tight">
              Start <span className="italic text-bordeaux">planning.</span>
            </h2>
            <SectionDivider className="mt-8" />
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link href="/vendors" className="btn-editorial">
                Browse Vendors
              </Link>
              <Link href="/account/signup" className="btn-editorial-ghost">
                Create Your Account
              </Link>
            </div>
            <p className="mt-12 text-sm text-ink-soft font-light">
              Contact: <CompanyDetail field="phone" /> · <CompanyDetail field="email" />
            </p>
          </RevealOnScroll>
        </div>
      </section>
    </main>
  );
}
