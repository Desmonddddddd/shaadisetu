import { buildWhatsappUrl } from "@/lib/whatsapp";

/**
 * Honest empty state for a city, category or search with no vendors. It does
 * not suggest supply exists: it sends the visitor to WhatsApp with what they need.
 */
export function EmptyVendorsNotice({
  cityName,
  categoryName,
  className = "py-16 text-center",
}: {
  cityName?: string;
  categoryName?: string;
  className?: string;
}) {
  const where = [categoryName, cityName].filter(Boolean).join(" in ");
  const question = where ? `I am looking for ${where}.` : "I could not find the vendors I need.";
  const href = buildWhatsappUrl({
    question,
    context: "Sent from an empty vendor listing on the ShaadiSetu website",
  });
  return (
    <div className={className}>
      <p className="text-slate-600">
        No vendors listed here yet. Tell us what you need on WhatsApp and we will help you find someone.
      </p>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-block px-5 py-3 bg-bordeaux text-cream text-[0.72rem] uppercase tracking-[0.22em] font-medium hover:bg-ink transition-colors"
      >
        Tell us on WhatsApp
      </a>
    </div>
  );
}
