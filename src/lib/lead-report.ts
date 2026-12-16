// Operator view of leads that did not reach anyone. Read-only.
// Run with `npm run leads:report`.
import { classifyRecipient, type RecipientProblem } from "@/lib/leads";
import type { PrismaClient } from "@/generated/prisma";

type ReportDb = Pick<PrismaClient, "enquiry" | "curatedRequest" | "vendor">;

export async function buildLeadReport(db: ReportDb | ReportDbLike) {
  const client = db as ReportDb;
  const unsent = { notifyStatus: { not: "sent" } };
  const [enquiries, curated, vendors] = await Promise.all([
    client.enquiry.findMany({
      where: unsent,
      orderBy: { createdAt: "asc" },
      include: { vendor: { select: { id: true, name: true, email: true } } },
    }),
    client.curatedRequest.findMany({ where: unsent, orderBy: { createdAt: "asc" } }),
    client.vendor.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { id: "asc" },
    }),
  ]);

  const vendorsWithoutEmail: Array<{
    id: string;
    name: string;
    problem: RecipientProblem;
  }> = [];
  for (const v of vendors) {
    const problem = classifyRecipient(v.email);
    if (problem !== "ok") vendorsWithoutEmail.push({ id: v.id, name: v.name, problem });
  }

  return { enquiries, curated, vendorsWithoutEmail };
}

// Loose shape so tests can pass a fake.
type ReportDbLike = Record<"enquiry" | "curatedRequest" | "vendor", { findMany: unknown }>;

// Visitor-supplied text goes to a terminal: drop control characters.
const clean = (s: string | null | undefined) =>
  (s ?? "-").replace(/[\u0000-\u001f\u007f-\u009f]+/g, " ");

export function formatLeadReport(
  report: Awaited<ReturnType<typeof buildLeadReport>>,
): string {
  const { enquiries, curated, vendorsWithoutEmail } = report;
  const lines = [`Enquiries not emailed to the vendor: ${enquiries.length}`];
  for (const e of enquiries) {
    lines.push(
      `  ${e.id}  ${e.createdAt.toISOString()}  [${e.notifyStatus}] ${clean(e.notifyError)}`,
      `    for ${clean(e.vendor.name)} (${e.vendor.id}, ${clean(e.vendor.email)})`,
      `    from ${clean(e.name)}, ${clean(e.phone)}, event ${clean(e.eventDate)}`,
    );
  }
  lines.push("", `Curated requests not emailed: ${curated.length}`);
  for (const c of curated) {
    lines.push(
      `  ${c.id}  ${c.createdAt.toISOString()}  [${c.notifyStatus}] ${clean(c.notifyError)}`,
      `    from ${clean(c.name)}, ${clean(c.email)}, ${clean(c.phone)}`,
      `    ${clean(c.message)}`,
    );
  }
  lines.push("", `Vendors with no usable email: ${vendorsWithoutEmail.length}`);
  for (const v of vendorsWithoutEmail) {
    lines.push(`  ${v.id}  ${clean(v.name)}  (${v.problem})`);
  }
  return lines.join("\n");
}
