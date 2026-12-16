import LegalPage, { Section, Bullets, Highlight } from "@/components/legal/LegalPage";
import { CompanyDetail } from "@/components/CompanyDetail";

export const metadata = {
  title: "Refund Policy — ShaadiSetu",
  description: "Nothing is paid to ShaadiSetu today. What to do about money paid to vendors.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      eyebrow="Refunds"
      title="Money paid"
      italicWord="to vendors."
      intro="ShaadiSetu does not take any payment on this site today, so there is nothing to refund from us."
      updatedOn="December 2026"
    >
      <Highlight>
        <strong className="font-medium text-ink">Short version:</strong> No
        online payments exist on ShaadiSetu. Money you pay a vendor goes
        directly to that vendor, and only the vendor can refund it.
      </Highlight>

      <Section title="Paid plans">
        <p>
          The membership page lists planned paid plans. They are not open and
          no payment is collected. If that changes, this page will be updated
          with refund terms before any payment is accepted.
        </p>
      </Section>

      <Section title="Money paid to a vendor">
        <p>
          ShaadiSetu does not collect, hold or pay out money between you and a
          vendor. If you have a dispute:
        </p>
        <Bullets
          items={[
            "Write to the vendor and keep a record of what you paid for and what was delivered.",
            "Check the cancellation and refund terms in your contract with the vendor.",
            <>
              If you cannot resolve it, write to <CompanyDetail field="email" />{" "}
              with both sides of the conversation. We may be able to help
              mediate, but we cannot promise an outcome or refund the vendor's money.
            </>,
          ]}
        />
      </Section>

      <Section title="Insurance and loans">
        <p>
          ShaadiSetu does not sell insurance or loans. Cancellation and refund
          terms are set by the provider you buy from.
        </p>
      </Section>
    </LegalPage>
  );
}
