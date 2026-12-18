// Core of the admin vendor-approval screen. Every function runs in one
// transaction, writes an AdminAuditLog row, and returns a fixed error code
// (never free text) so the UI can show a known message.
import { randomUUID } from "crypto";
import { z } from "zod";
import type { PrismaClient } from "../generated/prisma";
import { isSampleListing } from "./sample-listing";

export type AdminDb = Pick<PrismaClient, "$transaction">;

export type ErrorCode =
  | "invalid"
  | "account_missing"
  | "not_pending"
  | "not_active"
  | "vendor_missing"
  | "vendor_ambiguous"
  | "vendor_taken"
  | "sample_needs_ack"
  | "bad_city"
  | "bad_category"
  | "email_in_use";

export type Fail = { ok: false; code: ErrorCode };

class Abort extends Error {
  constructor(public code: ErrorCode) {
    super(code);
  }
}

const id = z.string().trim().min(1).max(100);
const linkSchema = z.object({
  accountId: id,
  vendor: z.string().trim().min(1).max(120),
  acknowledgeSample: z.boolean().optional(),
});
const createSchema = z.object({
  accountId: id,
  name: z.string().trim().min(2).max(120),
  cityId: id,
  categoryId: id,
});
const rejectSchema = z.object({
  accountId: id,
  reason: z.string().trim().max(500).optional(),
});
const visibilitySchema = z.object({
  vendorId: id,
  live: z.boolean(),
  acknowledgeSample: z.boolean().optional(),
});
const revokeSchema = z.object({ accountId: id });

type Tx = Parameters<Parameters<AdminDb["$transaction"]>[0]>[0];

async function run<T extends object>(
  db: AdminDb,
  work: (tx: Tx) => Promise<T>,
): Promise<({ ok: true } & T) | Fail> {
  try {
    const out = await db.$transaction((tx) => work(tx));
    return { ok: true, ...out };
  } catch (e) {
    if (e instanceof Abort) return { ok: false, code: e.code };
    // Unique violation: another account grabbed the same listing first.
    if ((e as { code?: string })?.code === "P2002") return { ok: false, code: "vendor_taken" };
    throw e;
  }
}

async function audit(tx: Tx, actorEmail: string, action: string, targetId: string, detail: string) {
  await tx.adminAuditLog.create({
    data: { actorEmail, action, targetId, detail: detail.slice(0, 1000) },
  });
}

async function loadAccount(tx: Tx, accountId: string, status: "pending" | "active") {
  const account = await tx.vendorAccount.findUnique({ where: { id: accountId } });
  if (!account) throw new Abort("account_missing");
  if (account.status !== status) throw new Abort(status === "pending" ? "not_pending" : "not_active");
  return account;
}

/** The status check lives in the WHERE so two admins cannot both win. */
async function transition(
  tx: Tx,
  accountId: string,
  from: "pending" | "active",
  data: { status: string; vendorId?: string | null },
) {
  const { count } = await tx.vendorAccount.updateMany({
    where: { id: accountId, status: from },
    data,
  });
  if (count !== 1) throw new Abort(from === "pending" ? "not_pending" : "not_active");
}

export async function approveAndLink(
  db: AdminDb,
  actorEmail: string,
  input: { accountId: string; vendor: string; acknowledgeSample?: boolean },
) {
  const p = linkSchema.safeParse(input);
  if (!p.success) return { ok: false, code: "invalid" } as Fail;
  const { accountId, vendor: ref, acknowledgeSample } = p.data;

  return run(db, async (tx) => {
    const account = await loadAccount(tx, accountId, "pending");

    let vendor = await tx.vendor.findUnique({
      where: { id: ref },
      select: { id: true, name: true, account: { select: { id: true } } },
    });
    if (!vendor) {
      const byName = await tx.vendor.findMany({
        where: { name: { equals: ref, mode: "insensitive" } },
        select: { id: true, name: true, account: { select: { id: true } } },
        take: 2,
      });
      if (byName.length > 1) throw new Abort("vendor_ambiguous");
      vendor = byName[0] ?? null;
    }
    if (!vendor) throw new Abort("vendor_missing");
    if (vendor.account && vendor.account.id !== account.id) throw new Abort("vendor_taken");
    const sample = isSampleListing(vendor);
    if (sample && !acknowledgeSample) throw new Abort("sample_needs_ack");

    await transition(tx, account.id, "pending", { vendorId: vendor.id, status: "active" });
    await audit(
      tx,
      actorEmail,
      "vendor.approve_link",
      account.id,
      `linked ${account.email} to ${vendor.id} (${vendor.name})${sample ? " [sample listing acknowledged]" : ""}`,
    );
    return { email: account.email, vendorName: vendor.name };
  });
}

export async function approveAndCreate(
  db: AdminDb,
  actorEmail: string,
  input: { accountId: string; name: string; cityId: string; categoryId: string },
) {
  const p = createSchema.safeParse(input);
  if (!p.success) return { ok: false, code: "invalid" } as Fail;
  const { accountId, name, cityId, categoryId } = p.data;

  return run(db, async (tx) => {
    const account = await loadAccount(tx, accountId, "pending");
    if (!(await tx.city.findUnique({ where: { id: cityId }, select: { id: true } }))) {
      throw new Abort("bad_city");
    }
    if (!(await tx.category.findUnique({ where: { id: categoryId }, select: { id: true } }))) {
      throw new Abort("bad_category");
    }
    // Vendor.email is unique and receives enquiry emails: never steal it.
    if (await tx.vendor.findUnique({ where: { email: account.email }, select: { id: true } })) {
      throw new Abort("email_in_use");
    }

    // Prefix keeps the id clear of the sample shape (v1..v90).
    const vendor = await tx.vendor.create({
      data: {
        id: `ven_${randomUUID()}`,
        name,
        description: "New listing, awaiting review.",
        cityId,
        categoryId,
        rating: 0,
        reviewCount: 0,
        priceRange: "",
        yearsExperience: 0,
        verified: false,
        tags: "[]",
        email: account.email,
        moderationState: "pending",
      },
    });
    await transition(tx, account.id, "pending", { vendorId: vendor.id, status: "active" });
    await audit(
      tx,
      actorEmail,
      "vendor.approve_create",
      account.id,
      `created listing ${vendor.id} (${name}) for ${account.email}; moderation pending, not verified`,
    );
    return { email: account.email, vendorName: name };
  });
}

export async function rejectAccount(
  db: AdminDb,
  actorEmail: string,
  input: { accountId: string; reason?: string },
) {
  const p = rejectSchema.safeParse(input);
  if (!p.success) return { ok: false, code: "invalid" } as Fail;
  return run(db, async (tx) => {
    const account = await loadAccount(tx, p.data.accountId, "pending");
    await transition(tx, account.id, "pending", { status: "rejected" });
    await audit(
      tx,
      actorEmail,
      "vendor.reject",
      account.id,
      `rejected ${account.email}${p.data.reason ? `: ${p.data.reason}` : ""}`,
    );
    return { email: account.email };
  });
}

/** Same effect as the CLI: unlinked and back to pending. Immediate. */
export async function revokeAccount(db: AdminDb, actorEmail: string, input: { accountId: string }) {
  const p = revokeSchema.safeParse(input);
  if (!p.success) return { ok: false, code: "invalid" } as Fail;
  return run(db, async (tx) => {
    const account = await loadAccount(tx, p.data.accountId, "active");
    await transition(tx, account.id, "active", { vendorId: null, status: "pending" });
    await audit(
      tx,
      actorEmail,
      "vendor.revoke",
      account.id,
      `revoked ${account.email} (was linked to ${account.vendorId ?? "nothing"})`,
    );
    return { email: account.email };
  });
}

/** Publish (live) or unpublish (pending) a listing. Sample listings need the explicit ack. */
export async function setListingVisibility(
  db: AdminDb,
  actorEmail: string,
  input: { vendorId: string; live: boolean; acknowledgeSample?: boolean },
) {
  const p = visibilitySchema.safeParse(input);
  if (!p.success) return { ok: false, code: "invalid" } as Fail;
  return run(db, async (tx) => {
    const vendor = await tx.vendor.findUnique({
      where: { id: p.data.vendorId },
      select: { id: true, name: true },
    });
    if (!vendor) throw new Abort("vendor_missing");
    const sample = isSampleListing(vendor);
    if (sample && !p.data.acknowledgeSample) throw new Abort("sample_needs_ack");
    const state = p.data.live ? "live" : "pending";
    await tx.vendor.update({ where: { id: vendor.id }, data: { moderationState: state } });
    await audit(
      tx,
      actorEmail,
      p.data.live ? "vendor.publish" : "vendor.unpublish",
      vendor.id,
      `${vendor.name} set to ${state}${sample ? " [sample listing acknowledged]" : ""}`,
    );
    return { vendorName: vendor.name };
  });
}
