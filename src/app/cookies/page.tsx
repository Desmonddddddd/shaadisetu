import LegalPage, { Section, Bullets, Highlight } from "@/components/legal/LegalPage";
import { CompanyDetail } from "@/components/CompanyDetail";

export const metadata = {
  title: "Cookie Policy — ShaadiSetu",
  description: "What ShaadiSetu stores in your browser and why.",
};

export default function CookiePolicyPage() {
  return (
    <LegalPage
      eyebrow="Cookies"
      title="What we store"
      italicWord="in your browser."
      intro="The site uses a sign-in cookie and a few items in your browser's local storage. Nothing is used for advertising."
      updatedOn="December 2026"
    >
      <Highlight>
        <strong className="font-medium text-ink">Short version:</strong> One
        sign-in cookie, plus local storage that keeps your own tools working.
        No advertising or tracking cookies.
      </Highlight>

      <Section title="What we set">
        <Bullets
          items={[
            "Sign-in session cookie: set when you sign in so signed-in pages know who you are. Required while you are logged in.",
            "Local storage: your compare tray, enquiry list, checklist, budget plan, Plan With Me result and SAATHI chat history. These stay on your device. Chat messages are sent to our server only when you send them.",
          ]}
        />
      </Section>

      <Section title="What we do not use">
        <Bullets
          items={[
            "Advertising, retargeting or cross-site tracking cookies.",
            "Analytics or session-replay tools.",
          ]}
        />
      </Section>

      <Section title="Managing it">
        <p>
          You can clear cookies and site data from your browser settings. If you
          block the sign-in cookie, you will not be able to stay signed in.
        </p>
      </Section>

      <Section title="Questions">
        <p>Write to <CompanyDetail field="email" />.</p>
      </Section>
    </LegalPage>
  );
}
