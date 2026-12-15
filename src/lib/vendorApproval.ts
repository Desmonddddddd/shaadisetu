// Manual approval of vendor accounts. Signup only ever creates pending,
// unlinked accounts; this is the single path that links one to a listing.
// Run it through scripts/vendor-accounts.ts after checking, outside the app,
// that the applicant really represents the business.
import type { PrismaClient } from "../generated/prisma";

export type ApprovalDb = Pick<PrismaClient, "vendor" | "vendorAccount">;

const normalise = (email: string) => email.trim().toLowerCase();

async function findAccount(db: ApprovalDb, email: string) {
  const account = await db.vendorAccount.findUnique({ where: { email: normalise(email) } });
  if (!account) throw new Error(`No vendor account for ${normalise(email)}.`);
  return account;
}

export async function approveVendorAccount(
  db: ApprovalDb,
  input: { email: string; vendorId: string },
): Promise<{ email: string; vendorName: string }> {
  const account = await findAccount(db, input.email);
  const vendor = await db.vendor.findUnique({ where: { id: input.vendorId } });
  if (!vendor) throw new Error(`No vendor listing with id ${input.vendorId}.`);
  if (account.vendorId && account.vendorId !== vendor.id) {
    throw new Error(
      `${account.email} is linked to listing ${account.vendorId}; revoke it first.`,
    );
  }
  const holder = await db.vendorAccount.findUnique({ where: { vendorId: vendor.id } });
  if (holder && holder.id !== account.id) {
    throw new Error(`Listing ${vendor.id} is already linked to ${holder.email}; revoke that first.`);
  }
  await db.vendorAccount.update({
    where: { id: account.id },
    data: { vendorId: vendor.id, status: "active" },
  });
  return { email: account.email, vendorName: vendor.name };
}

/** Takes effect immediately: every vendor request re-reads the account. */
export async function revokeVendorAccount(
  db: ApprovalDb,
  input: { email: string },
): Promise<{ email: string }> {
  const account = await findAccount(db, input.email);
  await db.vendorAccount.update({
    where: { id: account.id },
    data: { vendorId: null, status: "pending" },
  });
  return { email: account.email };
}

export async function listVendorAccounts(db: ApprovalDb) {
  return db.vendorAccount.findMany({
    select: { email: true, status: true, vendorId: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
}
