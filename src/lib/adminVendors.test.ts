// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  approveAndLink,
  approveAndCreate,
  rejectAccount,
  revokeAccount,
  setListingVisibility,
  type AdminDb,
} from "./adminVendors";

function makeDb() {
  const db = {
    vendorAccount: { findUnique: vi.fn(), updateMany: vi.fn() },
    vendor: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    city: { findUnique: vi.fn() },
    category: { findUnique: vi.fn() },
    adminAuditLog: { create: vi.fn() },
    $transaction: vi.fn(),
  };
  db.$transaction.mockImplementation(async (cb: (tx: unknown) => unknown) => cb(db));
  return db;
}
let db: ReturnType<typeof makeDb>;
const as = () => db as unknown as AdminDb;
const ADMIN = "owner@example.com";

const pending = { id: "acc1", email: "shop@biz.in", status: "pending", vendorId: null };
const realVendor = { id: "ven_abc", name: "Studio Lumen", account: null };

beforeEach(() => {
  db = makeDb();
  db.vendorAccount.findUnique.mockResolvedValue(pending);
  db.vendorAccount.updateMany.mockResolvedValue({ count: 1 });
  db.vendor.findUnique.mockResolvedValue(realVendor);
  db.vendor.findMany.mockResolvedValue([]);
  db.vendor.create.mockImplementation(async ({ data }: { data: { id: string } }) => data);
  db.city.findUnique.mockResolvedValue({ id: "c1" });
  db.category.findUnique.mockResolvedValue({ id: "photographers" });
});

describe("approveAndLink", () => {
  it("links the account, activates it and writes an audit entry in one transaction", async () => {
    const r = await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "ven_abc" });
    expect(r).toMatchObject({ ok: true, email: "shop@biz.in" });
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(db.vendorAccount.updateMany).toHaveBeenCalledWith({
      where: { id: "acc1", status: "pending" },
      data: { vendorId: "ven_abc", status: "active" },
    });
    const audit = db.adminAuditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({ actorEmail: ADMIN, action: "vendor.approve_link", targetId: "acc1" });
    expect(audit.detail).toContain("ven_abc");
  });

  it("refuses a listing already linked to another account", async () => {
    db.vendor.findUnique.mockResolvedValue({ ...realVendor, account: { id: "other" } });
    const r = await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "ven_abc" });
    expect(r).toEqual({ ok: false, code: "vendor_taken" });
    expect(db.vendorAccount.updateMany).not.toHaveBeenCalled();
    expect(db.adminAuditLog.create).not.toHaveBeenCalled();
  });

  it("maps a unique-constraint race to vendor_taken", async () => {
    db.vendorAccount.updateMany.mockRejectedValue(Object.assign(new Error("x"), { code: "P2002" }));
    const r = await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "ven_abc" });
    expect(r).toEqual({ ok: false, code: "vendor_taken" });
  });

  it("refuses a sample listing unless acknowledged", async () => {
    db.vendor.findUnique.mockResolvedValue({ id: "v12", name: "Demo", account: null });
    const r = await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "v12" });
    expect(r).toEqual({ ok: false, code: "sample_needs_ack" });
    expect(db.vendorAccount.updateMany).not.toHaveBeenCalled();
  });

  it("allows a sample listing when acknowledged and records that in the audit", async () => {
    db.vendor.findUnique.mockResolvedValue({ id: "v12", name: "Demo", account: null });
    const r = await approveAndLink(as(), ADMIN, {
      accountId: "acc1",
      vendor: "v12",
      acknowledgeSample: true,
    });
    expect(r.ok).toBe(true);
    expect(db.adminAuditLog.create.mock.calls[0][0].data.detail).toMatch(/sample/i);
  });

  it("resolves an exact name when it is unique, rejects an ambiguous one", async () => {
    db.vendor.findUnique.mockResolvedValue(null);
    db.vendor.findMany.mockResolvedValue([realVendor]);
    expect((await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "studio lumen" })).ok).toBe(true);
    db.vendor.findMany.mockResolvedValue([realVendor, { ...realVendor, id: "ven_2" }]);
    expect(await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "studio lumen" })).toEqual({
      ok: false,
      code: "vendor_ambiguous",
    });
  });

  it("reports an unknown listing and a non-pending account", async () => {
    db.vendor.findUnique.mockResolvedValue(null);
    expect(await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "nope" })).toEqual({
      ok: false,
      code: "vendor_missing",
    });
    db.vendorAccount.findUnique.mockResolvedValue({ ...pending, status: "active" });
    expect(await approveAndLink(as(), ADMIN, { accountId: "acc1", vendor: "ven_abc" })).toEqual({
      ok: false,
      code: "not_pending",
    });
  });

  it("rejects invalid input before touching the database", async () => {
    expect(await approveAndLink(as(), ADMIN, { accountId: "", vendor: "" })).toEqual({
      ok: false,
      code: "invalid",
    });
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});

describe("approveAndCreate", () => {
  const input = { accountId: "acc1", name: "  Studio Lumen ", cityId: "c1", categoryId: "photographers" };

  it("creates an unverified listing needing moderation and activates the account", async () => {
    db.vendor.findUnique.mockResolvedValue(null);
    const r = await approveAndCreate(as(), ADMIN, input);
    expect(r.ok).toBe(true);
    const { data } = db.vendor.create.mock.calls[0][0];
    expect(data).toMatchObject({
      name: "Studio Lumen",
      cityId: "c1",
      categoryId: "photographers",
      verified: false,
      moderationState: "pending",
      email: "shop@biz.in",
    });
    expect(data.id).not.toMatch(/^v\d+$/);
    expect(db.vendorAccount.updateMany).toHaveBeenCalledWith({
      where: { id: "acc1", status: "pending" },
      data: { vendorId: data.id, status: "active" },
    });
    expect(db.adminAuditLog.create.mock.calls[0][0].data.action).toBe("vendor.approve_create");
  });

  it("refuses an unknown city or category, and an email already on a listing", async () => {
    db.city.findUnique.mockResolvedValue(null);
    expect(await approveAndCreate(as(), ADMIN, input)).toEqual({ ok: false, code: "bad_city" });
    db.city.findUnique.mockResolvedValue({ id: "c1" });
    db.category.findUnique.mockResolvedValue(null);
    expect(await approveAndCreate(as(), ADMIN, input)).toEqual({ ok: false, code: "bad_category" });
    db.category.findUnique.mockResolvedValue({ id: "photographers" });
    db.vendor.findUnique.mockResolvedValue({ id: "x" });
    expect(await approveAndCreate(as(), ADMIN, input)).toEqual({ ok: false, code: "email_in_use" });
    expect(db.vendor.create).not.toHaveBeenCalled();
  });

  it("requires a business name", async () => {
    expect(await approveAndCreate(as(), ADMIN, { ...input, name: "  " })).toEqual({
      ok: false,
      code: "invalid",
    });
  });
});

describe("rejectAccount", () => {
  it("marks a pending account rejected and audits the reason", async () => {
    const r = await rejectAccount(as(), ADMIN, { accountId: "acc1", reason: "Could not verify" });
    expect(r.ok).toBe(true);
    expect(db.vendorAccount.updateMany).toHaveBeenCalledWith({
      where: { id: "acc1", status: "pending" },
      data: { status: "rejected" },
    });
    const audit = db.adminAuditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({ actorEmail: ADMIN, action: "vendor.reject", targetId: "acc1" });
    expect(audit.detail).toContain("Could not verify");
  });

  it("works without a reason and refuses non-pending accounts", async () => {
    expect((await rejectAccount(as(), ADMIN, { accountId: "acc1" })).ok).toBe(true);
    db.vendorAccount.findUnique.mockResolvedValue({ ...pending, status: "active" });
    expect(await rejectAccount(as(), ADMIN, { accountId: "acc1" })).toEqual({
      ok: false,
      code: "not_pending",
    });
  });

  it("caps an over-long reason", async () => {
    expect(await rejectAccount(as(), ADMIN, { accountId: "acc1", reason: "x".repeat(600) })).toEqual({
      ok: false,
      code: "invalid",
    });
  });
});

describe("revokeAccount", () => {
  it("unlinks an active account back to pending and audits it", async () => {
    db.vendorAccount.findUnique.mockResolvedValue({ ...pending, status: "active", vendorId: "ven_abc" });
    const r = await revokeAccount(as(), ADMIN, { accountId: "acc1" });
    expect(r.ok).toBe(true);
    expect(db.vendorAccount.updateMany).toHaveBeenCalledWith({
      where: { id: "acc1", status: "active" },
      data: { vendorId: null, status: "pending" },
    });
    const audit = db.adminAuditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({ actorEmail: ADMIN, action: "vendor.revoke", targetId: "acc1" });
    expect(audit.detail).toContain("ven_abc");
  });

  it("refuses an account that is not active", async () => {
    expect(await revokeAccount(as(), ADMIN, { accountId: "acc1" })).toEqual({ ok: false, code: "not_active" });
  });
});

describe("setListingVisibility", () => {
  it("publishes and unpublishes, auditing each", async () => {
    db.vendor.findUnique.mockResolvedValue({ id: "ven_abc", name: "Studio" });
    expect((await setListingVisibility(as(), ADMIN, { vendorId: "ven_abc", live: true })).ok).toBe(true);
    expect(db.vendor.update).toHaveBeenLastCalledWith({ where: { id: "ven_abc" }, data: { moderationState: "live" } });
    expect(db.adminAuditLog.create.mock.calls[0][0].data).toMatchObject({ action: "vendor.publish", targetId: "ven_abc" });
    await setListingVisibility(as(), ADMIN, { vendorId: "ven_abc", live: false });
    expect(db.vendor.update).toHaveBeenLastCalledWith({ where: { id: "ven_abc" }, data: { moderationState: "pending" } });
    expect(db.adminAuditLog.create.mock.calls[1][0].data.action).toBe("vendor.unpublish");
  });

  it("refuses sample listings without the ack, allows with it", async () => {
    db.vendor.findUnique.mockResolvedValue({ id: "v3", name: "Demo" });
    expect(await setListingVisibility(as(), ADMIN, { vendorId: "v3", live: false })).toEqual({ ok: false, code: "sample_needs_ack" });
    expect(db.vendor.update).not.toHaveBeenCalled();
    expect((await setListingVisibility(as(), ADMIN, { vendorId: "v3", live: false, acknowledgeSample: true })).ok).toBe(true);
  });

  it("reports a missing listing", async () => {
    db.vendor.findUnique.mockResolvedValue(null);
    expect(await setListingVisibility(as(), ADMIN, { vendorId: "x", live: true })).toEqual({ ok: false, code: "vendor_missing" });
  });
});
