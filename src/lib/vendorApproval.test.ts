// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  approveVendorAccount,
  revokeVendorAccount,
  listVendorAccounts,
  type ApprovalDb,
} from "./vendorApproval";

const account = { id: "a1", email: "owner@studio.in", vendorId: null, status: "pending" };

const db = {
  vendorAccount: { findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn() },
  vendor: { findUnique: vi.fn() },
};
const asDb = db as unknown as ApprovalDb;

/** findUnique is called by email (the applicant) and by vendorId (the holder). */
function accounts(applicant: object | null, holder: object | null = null) {
  db.vendorAccount.findUnique.mockImplementation(async ({ where }) =>
    "email" in where ? applicant : holder,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  db.vendor.findUnique.mockResolvedValue({ id: "v1", name: "Studio One" });
});

describe("approveVendorAccount", () => {
  it("links the account to the listing and activates it", async () => {
    accounts(account);
    await approveVendorAccount(asDb, { email: " Owner@Studio.in ", vendorId: "v1" });
    expect(db.vendorAccount.update).toHaveBeenCalledWith({
      where: { id: "a1" },
      data: { vendorId: "v1", status: "active" },
    });
  });

  it.each([
    ["the account does not exist", null, null, /No vendor account/],
    ["the listing is held by another account", account, { id: "a2", email: "x@y.in" }, /already linked to x@y\.in/],
    ["the account holds a different listing", { ...account, vendorId: "v9" }, null, /revoke/],
  ])("refuses when %s", async (_name, applicant, holder, message) => {
    accounts(applicant, holder);
    await expect(
      approveVendorAccount(asDb, { email: "owner@studio.in", vendorId: "v1" }),
    ).rejects.toThrow(message);
    expect(db.vendorAccount.update).not.toHaveBeenCalled();
  });

  it("refuses an unknown vendor id", async () => {
    accounts(account);
    db.vendor.findUnique.mockResolvedValue(null);
    await expect(
      approveVendorAccount(asDb, { email: "owner@studio.in", vendorId: "nope" }),
    ).rejects.toThrow(/No vendor listing/);
    expect(db.vendorAccount.update).not.toHaveBeenCalled();
  });
});

describe("revokeVendorAccount", () => {
  it("unlinks the account and sets it back to pending", async () => {
    accounts({ ...account, vendorId: "v1", status: "active" });
    await revokeVendorAccount(asDb, { email: "owner@studio.in" });
    expect(db.vendorAccount.update).toHaveBeenCalledWith({
      where: { id: "a1" },
      data: { vendorId: null, status: "pending" },
    });
  });
});

describe("listVendorAccounts", () => {
  it("never selects password hashes", async () => {
    db.vendorAccount.findMany.mockResolvedValue([]);
    await listVendorAccounts(asDb);
    const { select } = db.vendorAccount.findMany.mock.calls[0][0];
    expect(select.passwordHash).toBeUndefined();
    expect(select.email).toBe(true);
  });
});
