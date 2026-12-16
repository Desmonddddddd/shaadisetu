import Link from "next/link";

const CheckIcon = () => (
  <svg className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const CrossIcon = () => (
  <svg className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

interface Feature {
  text: string;
  included: boolean;
  highlight?: string;
}

interface Plan {
  name: string;
  price: string;
  period: string;
  description: string;
  popular?: boolean;
  elite?: boolean;
  features: Feature[];
  cta: string;
}

const WHATSAPP = "https://wa.me/917310815050?text=Hi%2C%20I%27d%20like%20to%20join%20the%20ShaadiSetu%20waitlist";

const plans: Plan[] = [
  {
    name: "Free",
    price: "Free",
    period: "",
    description: "Everything on the site today",
    features: [
      { text: "Browse the vendor directory", included: true },
      { text: "Save vendors and compare them", included: true },
      { text: "Send enquiries to vendors", included: true },
      { text: "Budget planner and checklist", included: true },
      { text: "Plan With Me journey", included: true },
    ],
    cta: "Create a free account",
  },
  {
    name: "Pro",
    price: "₹1,499",
    period: "/year",
    description: "Not open yet. Join the waitlist",
    popular: true,
    features: [
      { text: "Everything in Free", included: true },
      { text: "Help from the ShaadiSetu team on WhatsApp", included: true, highlight: "Details to be confirmed at launch" },
    ],
    cta: "Join the waitlist on WhatsApp",
  },
  {
    name: "Elite",
    price: "₹2,999",
    period: "/year",
    description: "Not open yet. Join the waitlist",
    elite: true,
    features: [
      { text: "Everything in Pro", included: true },
      { text: "Personal help shortlisting vendors", included: true, highlight: "Details to be confirmed at launch" },
    ],
    cta: "Join the waitlist on WhatsApp",
  },
];

const faqs = [
  {
    q: "Can I pay for Pro or Elite today?",
    a: "Not yet. There is no online payment on this site. Message us on WhatsApp and we will tell you when the paid plans open.",
  },
  {
    q: "What does the free plan include?",
    a: "Everything listed under Free is available now, with no payment details needed.",
  },
  {
    q: "What will Pro and Elite include?",
    a: "The final list will be confirmed before the plans open. Message us on WhatsApp if you want to know more.",
  },
];

export default function PricingPage() {
  return (
    <section className="min-h-screen bg-gradient-to-br from-shaadi-light via-white to-shaadi-warm-gray">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-shaadi-red via-shaadi-rose to-shaadi-pink" />
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 25% 25%, white 1px, transparent 1px), radial-gradient(circle at 75% 75%, white 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
        <div className="relative max-w-4xl mx-auto px-4 py-16 md:py-20 text-center">
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white">
            Membership
          </h1>
          <p className="mt-3 text-rose-100 text-base md:text-lg max-w-xl mx-auto">
            Free planning tools today. Paid plans are not open yet, and no payment is taken on this site.
          </p>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-6xl mx-auto px-4 -mt-10 relative z-10">
        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative bg-white rounded-2xl border overflow-hidden flex flex-col ${
                plan.popular
                  ? "border-shaadi-rose shadow-xl ring-2 ring-shaadi-rose/20 scale-[1.02] md:scale-105"
                  : plan.elite
                  ? "border-amber-300 shadow-lg"
                  : "border-gray-200 shadow-sm"
              }`}
            >
              {/* Popular badge */}
              {plan.popular && (
                <div className="bg-gradient-to-r from-shaadi-red to-shaadi-rose text-white text-xs font-bold text-center py-1.5 uppercase tracking-wider">
                  Waitlist
                </div>
              )}
              {plan.elite && (
                <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-white text-xs font-bold text-center py-1.5 uppercase tracking-wider">
                  Waitlist
                </div>
              )}

              <div className="p-6 md:p-8 flex flex-col flex-1">
                {/* Plan header */}
                <div className="mb-6">
                  <h2 className={`text-xl font-bold ${plan.elite ? "text-amber-600" : plan.popular ? "text-shaadi-red" : "text-slate-900"}`}>
                    {plan.name}
                  </h2>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-4xl font-bold text-slate-900">{plan.price}</span>
                    {plan.period && <span className="text-sm text-slate-500">{plan.period}</span>}
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{plan.description}</p>
                </div>

                {/* Features */}
                <ul className="space-y-3 flex-1">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      {feature.included ? <CheckIcon /> : <CrossIcon />}
                      <span className={`text-sm ${feature.included ? "text-slate-700" : "text-slate-400"}`}>
                        {feature.text}
                        {feature.highlight && (
                          <span className="block text-xs text-slate-400 mt-0.5">{feature.highlight}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <div className="mt-8">
                  <Link
                    href={plan.price === "Free" ? "/account/signup" : WHATSAPP}
                    className={`block w-full py-3 text-sm font-semibold text-center rounded-lg transition-opacity hover:opacity-90 ${
                      plan.popular
                        ? "bg-gradient-to-r from-shaadi-red via-shaadi-rose to-shaadi-pink text-white shadow-sm"
                        : plan.elite
                        ? "bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-sm"
                        : "bg-white text-slate-700 border-2 border-gray-200 hover:border-shaadi-rose hover:text-shaadi-red"
                    }`}
                  >
                    {plan.cta}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ */}
      <div className="max-w-2xl mx-auto px-4 py-16 md:py-20">
        <h2 className="text-2xl font-bold text-slate-900 text-center mb-8">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-semibold text-slate-900">{faq.q}</h3>
              <p className="mt-2 text-sm text-slate-500 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
