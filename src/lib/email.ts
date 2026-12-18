import { Resend } from "resend";
import { escapeHtml } from "./escapeHtml";

const FROM = process.env.RESEND_FROM ?? "ShaadiSetu <onboarding@resend.dev>";

let cached: Resend | null = null;
function client(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!cached) cached = new Resend(key);
  return cached;
}

/** Thrown when there is no API key or destination, so nothing was sent. */
export class EmailNotConfiguredError extends Error {}

// The send functions resolve only when Resend accepted the message. Resend
// reports failures as `{ error }` instead of throwing, so check it here.
async function deliver(
  message: Parameters<Resend["emails"]["send"]>[0],
): Promise<void> {
  const c = client();
  if (!c) throw new EmailNotConfiguredError("RESEND_API_KEY is not configured");
  const { error } = await c.emails.send(message);
  if (error) throw new Error(`Resend: ${error.message}`);
}

export interface EnquiryEmailInput {
  name: string;
  phone: string;
  eventDate: string;
  eventType: string;
  requirements: string;
}

export async function sendNewEnquiryEmail(
  vendor: { email: string | null; name: string },
  enquiry: EnquiryEmailInput,
): Promise<void> {
  if (!vendor.email) throw new EmailNotConfiguredError("Vendor has no email");

  const subject = `New enquiry from ${enquiry.name} on ShaadiSetu`;
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 560px;">
      <h2 style="color: #be185d;">You have a new enquiry, ${escapeHtml(vendor.name)}!</h2>
      <p><strong>${escapeHtml(enquiry.name)}</strong> (${escapeHtml(enquiry.phone)}) is interested in your services.</p>
      <ul style="line-height: 1.6;">
        <li>Event date: ${escapeHtml(enquiry.eventDate)}</li>
        <li>Event type: ${escapeHtml(enquiry.eventType)}</li>
        <li>Requirements: ${escapeHtml(enquiry.requirements)}</li>
      </ul>
      <p>Log in to your dashboard to respond.</p>
    </div>
  `;
  await deliver({ from: FROM, to: vendor.email, subject, html });
}

export interface CuratedRequestEmailInput {
  name: string;
  email: string;
  phone?: string;
  message: string;
}

// No default: we do not send people's details to an inbox nobody has confirmed.
const CURATED_INBOX = process.env.CURATED_INBOX;

export async function sendCuratedRequestEmail(
  input: CuratedRequestEmailInput,
): Promise<void> {
  if (!CURATED_INBOX) {
    throw new EmailNotConfiguredError("CURATED_INBOX is not configured");
  }

  const subject = `Curated request from ${input.name}`;
  const escape = (s: string) =>
    s.replace(/[&<>"']/g, (ch) =>
      ch === "&"
        ? "&amp;"
        : ch === "<"
          ? "&lt;"
          : ch === ">"
            ? "&gt;"
            : ch === "\""
              ? "&quot;"
              : "&#39;",
    );
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 560px;">
      <h2 style="color: #be185d;">New curated request</h2>
      <p><strong>${escape(input.name)}</strong> sent a request from the footer.</p>
      <ul style="line-height: 1.6;">
        <li>Email: <a href="mailto:${escape(input.email)}">${escape(input.email)}</a></li>
        <li>Phone: ${input.phone ? escape(input.phone) : "—"}</li>
      </ul>
      <p style="white-space: pre-wrap; border-left: 3px solid #be185d; padding-left: 12px; color: #333;">${escape(input.message)}</p>
    </div>
  `;
  await deliver({
    from: FROM,
    to: CURATED_INBOX,
    replyTo: input.email,
    subject,
    html,
  });
}

/** Plain-text nudge to the operator. Ids only, no customer details. */
export async function sendOperatorAlert(text: string): Promise<void> {
  if (!CURATED_INBOX) {
    throw new EmailNotConfiguredError("CURATED_INBOX is not configured");
  }
  await deliver({
    from: FROM,
    to: CURATED_INBOX,
    subject: "ShaadiSetu: a lead was not delivered",
    text,
  });
}

/** Best-effort "you're approved" note to a vendor. Throws when not configured. */
export async function sendVendorApprovedEmail(to: string, businessName: string): Promise<void> {
  const html = `
    <div style="font-family: -apple-system, sans-serif; max-width: 560px;">
      <h2 style="color: #be185d;">Your ShaadiSetu account is approved</h2>
      <p>${escapeHtml(businessName)} is now linked to your vendor account. Log in to manage your listing.</p>
    </div>
  `;
  await deliver({ from: FROM, to, subject: "Your ShaadiSetu vendor account is approved", html });
}
