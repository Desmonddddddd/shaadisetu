// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const requireAdmin = vi.hoisted(() => vi.fn());
const core = vi.hoisted(() => ({
  approveAndLink: vi.fn(),
  approveAndCreate: vi.fn(),
  rejectAccount: vi.fn(),
  revokeAccount: vi.fn(),
  setListingVisibility: vi.fn(),
}));
const redirect = vi.hoisted(() =>
  vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
);
const revalidatePath = vi.hoisted(() => vi.fn());
const sendVendorApprovedEmail = vi.hoisted(() => vi.fn());
vi.mock("@/lib/admin", () => ({ requireAdmin }));
vi.mock("@/lib/adminVendors", () => core);
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/email", () => ({ sendVendorApprovedEmail }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath }));

import {
  approveLinkAction,
  approveCreateAction,
  rejectAction,
  revokeAction,
  setVisibilityAction,
} from "./admin";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
const run = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return (e as Error).message;
  }
  return "no-redirect";
};

beforeEach(() => {
  vi.resetAllMocks();
  redirect.mockImplementation((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  });
  requireAdmin.mockResolvedValue({ email: "owner@example.com" });
  sendVendorApprovedEmail.mockResolvedValue(undefined);
});

describe("every action re-checks admin first", () => {
  it.each([
    ["approveLink", () => approveLinkAction(form({ accountId: "a", vendor: "v" })), "approveAndLink"],
    ["approveCreate", () => approveCreateAction(form({ accountId: "a" })), "approveAndCreate"],
    ["reject", () => rejectAction(form({ accountId: "a" })), "rejectAccount"],
    ["revoke", () => revokeAction(form({ accountId: "a" })), "revokeAccount"],
    ["visibility", () => setVisibilityAction(form({ vendorId: "a", live: "true" })), "setListingVisibility"],
  ])("%s does nothing for a non-admin", async (_n, call, fn) => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    expect(await run(call())).toBe("NEXT_NOT_FOUND");
    expect(core[fn as keyof typeof core]).not.toHaveBeenCalled();
  });
});

describe("actions", () => {
  it("approveLink passes the admin email and the sample checkbox, then redirects with a code", async () => {
    core.approveAndLink.mockResolvedValue({ ok: true, email: "s@b.in", vendorName: "Studio" });
    const msg = await run(
      approveLinkAction(form({ accountId: "acc1", vendor: "v12", ackSample: "on" })),
    );
    expect(core.approveAndLink).toHaveBeenCalledWith(expect.anything(), "owner@example.com", {
      accountId: "acc1",
      vendor: "v12",
      acknowledgeSample: true,
    });
    expect(msg).toBe("REDIRECT:/admin/vendors?done=approved");
    expect(sendVendorApprovedEmail).toHaveBeenCalledWith("s@b.in", "Studio");
  });

  it("an email failure never fails the action", async () => {
    core.approveAndLink.mockResolvedValue({ ok: true, email: "s@b.in", vendorName: "Studio" });
    sendVendorApprovedEmail.mockRejectedValue(new Error("not configured"));
    expect(await run(approveLinkAction(form({ accountId: "a", vendor: "ven_1" })))).toBe(
      "REDIRECT:/admin/vendors?done=approved",
    );
  });

  it("a failure redirects with a fixed error code and sends no email", async () => {
    core.approveAndLink.mockResolvedValue({ ok: false, code: "vendor_taken" });
    expect(await run(approveLinkAction(form({ accountId: "a", vendor: "ven_1" })))).toBe(
      "REDIRECT:/admin/vendors?err=vendor_taken",
    );
    expect(sendVendorApprovedEmail).not.toHaveBeenCalled();
  });

  it("approveCreate, reject and revoke map their results", async () => {
    core.approveAndCreate.mockResolvedValue({ ok: true, email: "s@b.in", vendorName: "Studio" });
    expect(
      await run(approveCreateAction(form({ accountId: "a", name: "Studio", cityId: "c", categoryId: "k" }))),
    ).toBe("REDIRECT:/admin/vendors?done=created");
    core.rejectAccount.mockResolvedValue({ ok: true, email: "s@b.in" });
    expect(await run(rejectAction(form({ accountId: "a", reason: "no" })))).toBe(
      "REDIRECT:/admin/vendors?done=rejected",
    );
    expect(core.rejectAccount).toHaveBeenCalledWith(expect.anything(), "owner@example.com", {
      accountId: "a",
      reason: "no",
    });
    core.revokeAccount.mockResolvedValue({ ok: true, email: "s@b.in" });
    expect(await run(revokeAction(form({ accountId: "a" })))).toBe("REDIRECT:/admin/vendors?done=revoked");
  });
});

describe("setVisibilityAction", () => {
  it("passes live flag and sample ack, redirects with a code", async () => {
    core.setListingVisibility.mockResolvedValue({ ok: true, vendorName: "S" });
    expect(await run(setVisibilityAction(form({ vendorId: "v1", live: "true", ackSample: "on" })))).toBe(
      "REDIRECT:/admin/vendors?done=published",
    );
    expect(core.setListingVisibility).toHaveBeenCalledWith(expect.anything(), "owner@example.com", {
      vendorId: "v1",
      live: true,
      acknowledgeSample: true,
    });
    expect(await run(setVisibilityAction(form({ vendorId: "v1", live: "false" })))).toBe(
      "REDIRECT:/admin/vendors?done=unpublished",
    );
  });
});
