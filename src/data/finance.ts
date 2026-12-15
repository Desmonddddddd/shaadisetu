// General guidance on wedding insurance and wedding loans. No partners are
// listed: ShaadiSetu has no agreement with any insurer or lender.
//
// LEGAL: ShaadiSetu does not sell or distribute financial products. Show the
// disclaimer below in every consumer-facing finance page.

export const FINANCE_DISCLAIMER =
  "ShaadiSetu does not sell or distribute financial products and has no insurer or lending partners. This is general guidance only. Check rates, terms and coverage with the provider before deciding.";

export type FinanceProduct = "insurance" | "loan";

export interface FinanceProductSpec {
  slug: FinanceProduct;
  eyebrow: string;
  title: string;
  italicWord: string;
  blurb: string;
  hero: string;
  // What it is — first explainer block, plain English.
  whatItIs: string[];
  // Who it's for — second block.
  whoItIsFor: string[];
  // 3-step "how it works" timeline.
  howItWorks: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
}

export const FINANCE_PRODUCTS: FinanceProductSpec[] = [
  {
    slug: "insurance",
    eyebrow: "Wedding Insurance",
    title: "Insure the day so you can",
    italicWord: "actually enjoy it.",
    blurb:
      "From a vendor no-show to a venue fire, wedding insurance covers the things you cannot replan in 24 hours. Premiums start at a fraction of a single decor invoice.",
    hero: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=2400&q=80",
    whatItIs: [
      "A short-term insurance contract — typically 7 to 30 days — that reimburses you for losses tied to your wedding events.",
      "Standard cover includes venue/equipment damage, vendor non-performance, public liability, and personal accident for the couple and immediate family.",
      "The premium depends on the sum insured, the venue and the dates, so ask for a written quote.",
    ],
    whoItIsFor: [
      "Couples spending ₹15L or more on the wedding — the financial loss from a cancellation is real.",
      "Destination weddings, where venue commitments, travel, and vendor logistics layer up risk.",
      "Anyone hosting between June and September (monsoon) or in regions prone to civic disruption.",
    ],
    howItWorks: [
      {
        title: "Pick a sum insured",
        body: "Total up vendor invoices, advance payments, and venue commitments. That is your sum insured.",
      },
      {
        title: "Compare quotes",
        body: "Coverage, premium, and exclusions vary widely. The cheapest premium often skips the most likely risks.",
      },
      {
        title: "Buy early",
        body: "Some insurers need the policy to be live well before the first event, so do not leave it to the last week.",
      },
    ],
    faqs: [
      {
        q: "Will it cover a no-show by my decor team?",
        a: "Most policies cover vendor non-performance only when the vendor signed a written contract with you. Verbal commitments and informal advance payments are usually excluded.",
      },
      {
        q: "Is COVID-style cancellation covered?",
        a: "Pandemic and government-ordered cancellations are often excluded. Read the policy wording line by line.",
      },
      {
        q: "How fast does a claim settle?",
        a: "It varies by insurer. File within the claim window with itemised invoices and a written event-cancellation letter from the venue.",
      },
    ],
  },
  {
    slug: "loan",
    eyebrow: "Wedding Loan",
    title: "A loan you take",
    italicWord: "with eyes wide open.",
    blurb:
      "A wedding loan is just an unsecured personal loan with a friendlier name. The interest rate, tenure, and pre-payment penalty are what matter — not the marketing.",
    hero: "https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=2400&q=80",
    whatItIs: [
      "An unsecured personal loan typically marketed as a wedding loan. No collateral; approval is based on income and credit score.",
      "Tenure and interest rate vary by lender and by your credit profile.",
      "Lenders usually charge a processing fee. Pre-payment penalties vary, so read this clause carefully.",
    ],
    whoItIsFor: [
      "Couples with stable income who prefer to spread a one-time wedding spend over 2–4 years.",
      "Families bridging a short timing gap — e.g., a deposit refund or maturing investment due after the wedding.",
      "Not for: anyone whose total EMI burden after the loan would exceed 40% of monthly income.",
    ],
    howItWorks: [
      {
        title: "Check your CIBIL score",
        body: "A higher score generally gets you a lower rate. Check it before you apply.",
      },
      {
        title: "Compare APR, not headline rate",
        body: "APR includes processing fee and charges — that is the real cost. A 'lower' rate with high fees is often worse.",
      },
      {
        title: "Negotiate pre-payment terms",
        body: "Aim for a loan with zero pre-payment penalty after 12 months, so a windfall (gift, bonus) can clear it early.",
      },
    ],
    faqs: [
      {
        q: "Should I take a loan for a wedding I cannot afford?",
        a: "Frankly — no. A wedding loan makes sense to smooth timing or avoid liquidating long-term investments. It does not make sense to fund a wedding 30% larger than your savings allow.",
      },
      {
        q: "Will it hurt my CIBIL score?",
        a: "A new loan application can lower your score for a while. Paying on time helps it recover.",
      },
      {
        q: "Can both partners co-borrow?",
        a: "Most banks allow a joint personal loan with a co-applicant — typically the spouse or a parent. It usually unlocks a higher loan amount.",
      },
    ],
  },
];

export function getFinanceProduct(slug: FinanceProduct): FinanceProductSpec | undefined {
  return FINANCE_PRODUCTS.find((p) => p.slug === slug);
}
