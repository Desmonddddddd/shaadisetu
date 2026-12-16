import LegalPage, { Section, Bullets, Highlight } from "@/components/legal/LegalPage";
import { CompanyDetail } from "@/components/CompanyDetail";

export const metadata = {
  title: "Privacy Policy — ShaadiSetu",
  description: "What ShaadiSetu collects, what it is used for and who receives it.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Your data,"
      italicWord="in plain words."
      intro="This page lists what the site collects and where it goes. It describes the site as it works today."
      updatedOn="December 2026"
    >
      <Highlight>
        <strong className="font-medium text-ink">Short version:</strong> We
        keep what you give us (account details, enquiries, saved vendors, and
        anything you put into your wedding site) so the features work. We do
        not sell your data.
      </Highlight>

      <Section title="Who runs the site">
        <p>
          ShaadiSetu is run by <CompanyDetail field="legalName" />, based in
          Chandigarh, India. For privacy questions, contact{" "}
          <CompanyDetail field="email" /> or <CompanyDetail field="phone" />.
        </p>
      </Section>

      <Section title="What we collect">
        <Bullets
          items={[
            "Account details: your email address, name and a hashed password.",
            "Enquiries and requests: the name, phone, email, event date and message you type into an enquiry, curated request or finance question form.",
            "Saved vendors and your wedding microsite details, if you use those features.",
            "Chat messages you send to SAATHI, the chatbot.",
            "Your Plan With Me answers. They are sent to our server to match listings and are not stored there.",
            "Technical data that any web server sees, such as IP address and browser type. The IP address is also used to limit repeated requests.",
          ]}
        />
        <p>
          We do not run advertising trackers. We have not set up our own
          analytics or a newsletter.
        </p>
      </Section>

      <Section title="Who receives it">
        <Bullets
          items={[
            "Vercel hosts the site and its servers.",
            "Our email delivery provider sends enquiry notifications to our inbox.",
            "Anthropic receives your SAATHI chat messages in order to generate replies.",
            "A vendor receives the details in an enquiry you send to that vendor. Sample listings are demo profiles, so nobody receives those enquiries.",
            "Authorities, if the law requires it.",
          ]}
        />
      </Section>

      <Section title="Stored in your browser">
        <p>
          Your compare tray, enquiry list, checklist, budget plan and Plan With
          Me result are saved in your browser only. Clearing your browser data
          removes them.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          You can ask to see, correct or delete the data we hold about you by
          writing to <CompanyDetail field="email" />. We delete on request;
          there is no automatic deletion schedule yet.
        </p>
      </Section>

      <Section title="Security and children">
        <p>
          Passwords are hashed and traffic uses HTTPS. No system is perfectly
          secure. The site is for people aged 18 or over.
        </p>
      </Section>

      <Section title="Changes">
        <p>When we change how we handle data, we will update this page and its date.</p>
      </Section>
    </LegalPage>
  );
}
