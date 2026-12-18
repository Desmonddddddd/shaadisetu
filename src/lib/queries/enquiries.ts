import { db } from "@/lib/db";
import type { Enquiry } from "@/generated/prisma";

export type EnquiryListItem = Enquiry & { unread: boolean };

export async function getInboxForVendor(vendorId: string): Promise<EnquiryListItem[]> {
  const rows = await db.enquiry.findMany({
    where: { vendorId },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((r) => ({ ...r, unread: r.readAt === null }));
}

export async function getEnquiryForVendor(
  enquiryId: string,
  vendorId: string,
): Promise<Enquiry | null> {
  return db.enquiry.findFirst({ where: { id: enquiryId, vendorId } });
}

/** Safe to call while rendering: a plain write, with no cache revalidation. */
export async function markEnquiryRead(enquiryId: string, vendorId: string): Promise<void> {
  await db.enquiry.updateMany({
    where: { id: enquiryId, vendorId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function getUnreadCountForVendor(vendorId: string): Promise<number> {
  return db.enquiry.count({ where: { vendorId, readAt: null } });
}

export interface CreateEnquiryInput {
  vendorId: string;
  name: string;
  phone: string;
  eventDate: string;
  eventType: string;
  requirements: string;
  userId?: string | null;
}

/** Thrown when an enquiry names a vendor that does not exist or is not live. */
export class VendorUnavailableError extends Error {
  constructor() {
    super("Vendor not found");
    this.name = "VendorUnavailableError";
  }
}

export async function createEnquiry(input: CreateEnquiryInput): Promise<{ id: string }> {
  // Hidden or pending vendors take no enquiries.
  const vendor = await db.vendor.findFirst({
    where: { id: input.vendorId, moderationState: "live" },
    select: { id: true },
  });
  if (!vendor) throw new VendorUnavailableError();
  const row = await db.enquiry.create({
    data: {
      vendorId: input.vendorId,
      name: input.name,
      phone: input.phone,
      eventDate: input.eventDate,
      eventType: input.eventType,
      requirements: input.requirements,
      userId: input.userId ?? null,
    },
    select: { id: true },
  });
  return { id: row.id };
}
