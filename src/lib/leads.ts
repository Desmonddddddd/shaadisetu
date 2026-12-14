// Delivery of enquiries and curated requests. The rule: store the lead first,
// only call it delivered when the email provider accepted it, and leave a
// status behind that an operator can query (scripts/lead-report.ts).
//
// notifyStatus values:
//   pending        nothing confirmed (also every row older than this column)
//   sent           accepted by Resend (not proof of inbox delivery)
//   failed         send rejected or timed out
//   not_configured no API key or no destination inbox
//   no_recipient   the vendor has no email that could ever receive it
import { db } from "@/lib/db";
import {
  EmailNotConfiguredError,
  sendCuratedRequestEmail,
  sendNewEnquiryEmail,
  sendOperatorAlert,
  type CuratedRequestEmailInput,
  type EnquiryEmailInput,
} from "@/lib/email";

export type NotifyStatus =
  | "pending"
  | "sent"
  | "failed"
  | "not_configured"
  | "no_recipient";

export type RecipientProblem = "missing" | "undeliverable";

const SEND_TIMEOUT_MS = 8_000;

// Reserved names (RFC 2606 / 6761). The seed data uses `.test`.
const RESERVED = /(^|[@.])(test|example|invalid|localhost|example\.(com|net|org))$/i;

export function classifyRecipient(
  email: string | null | undefined,
): "ok" | RecipientProblem {
  const value = email?.trim() ?? "";
  if (!/^[^\s@]+@[^\s@]+$/.test(value)) return "missing";
  if (RESERVED.test(value)) return "undeliverable";
  return value.split("@")[1].includes(".") ? "ok" : "undeliverable";
}

interface Outcome {
  notifyStatus: NotifyStatus;
  notifyError: string | null;
  notifiedAt: Date | null;
}

const notSent = (notifyStatus: NotifyStatus, reason: string): Outcome => ({
  notifyStatus,
  notifyError: reason.slice(0, 500),
  notifiedAt: null,
});

async function attempt(send: () => Promise<void>): Promise<Outcome> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      send(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("Email send timed out")),
          SEND_TIMEOUT_MS,
        );
      }),
    ]);
    return { notifyStatus: "sent", notifyError: null, notifiedAt: new Date() };
  } catch (e) {
    return notSent(
      e instanceof EmailNotConfiguredError ? "not_configured" : "failed",
      e instanceof Error ? e.message : String(e),
    );
  } finally {
    clearTimeout(timer);
  }
}

/** Never throws: the enquiry is already stored when this runs. */
export async function notifyVendorOfEnquiry(
  enquiryId: string,
  vendorId: string,
  enquiry: EnquiryEmailInput,
): Promise<boolean> {
  let outcome: Outcome;
  try {
    const vendor = await db.vendor.findUnique({
      where: { id: vendorId },
      select: { email: true, name: true },
    });
    const recipient = classifyRecipient(vendor?.email);
    outcome =
      vendor && recipient === "ok"
        ? await attempt(() => sendNewEnquiryEmail(vendor, enquiry))
        : notSent("no_recipient", `Vendor email is ${recipient}`);
  } catch (e) {
    outcome = notSent("failed", e instanceof Error ? e.message : String(e));
  }

  try {
    await db.enquiry.update({ where: { id: enquiryId }, data: outcome });
  } catch (e) {
    console.error(`[leads] could not record status for enquiry ${enquiryId}`, e);
  }

  if (outcome.notifyStatus === "sent") return true;

  const summary = `Enquiry ${enquiryId} for vendor ${vendorId} was not emailed (${outcome.notifyStatus}: ${outcome.notifyError}).`;
  console.error(`[leads] ${summary}`);
  await attempt(() =>
    sendOperatorAlert(`${summary}\nRun the lead report and pass it on.`),
  );
  return false;
}

/**
 * `saved: false, delivered: false` means the request is lost and the caller
 * must report an error.
 */
export async function submitCuratedRequest(
  input: CuratedRequestEmailInput,
): Promise<{ saved: boolean; delivered: boolean }> {
  let id: string | null = null;
  try {
    const row = await db.curatedRequest.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        message: input.message,
      },
      select: { id: true },
    });
    id = row.id;
  } catch (e) {
    console.error("[leads] could not store curated request", e);
  }

  const outcome = await attempt(() => sendCuratedRequestEmail(input));
  if (outcome.notifyStatus !== "sent") {
    console.error(
      `[leads] curated request ${id ?? "(not stored)"} was not emailed (${outcome.notifyStatus}: ${outcome.notifyError})`,
    );
  }
  if (id) {
    try {
      await db.curatedRequest.update({ where: { id }, data: outcome });
    } catch (e) {
      console.error(`[leads] could not record status for curated request ${id}`, e);
    }
  }
  return { saved: id !== null, delivered: outcome.notifyStatus === "sent" };
}
