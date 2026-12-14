// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const db = vi.hoisted(() => ({
  vendor: { findUnique: vi.fn() },
  enquiry: { update: vi.fn() },
  curatedRequest: { create: vi.fn(), update: vi.fn() },
}));
const email = vi.hoisted(() => ({
  sendNewEnquiryEmail: vi.fn(),
  sendCuratedRequestEmail: vi.fn(),
  sendOperatorAlert: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/email", async () => {
  class EmailNotConfiguredError extends Error {}
  return { ...email, EmailNotConfiguredError };
});

import { classifyRecipient, notifyVendorOfEnquiry, submitCuratedRequest } from "./leads";
import { EmailNotConfiguredError } from "@/lib/email";

const data = {
  name: "Priya",
  phone: "9876543210",
  eventDate: "2099-12-31",
  eventType: "wedding",
  requirements: "Two day photography.",
};
const curated = { name: "Priya", email: "p@gmail.com", message: "Need a venue in Jaipur." };

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  db.vendor.findUnique.mockResolvedValue({ name: "Studio", email: "studio@realvendor.in" });
  db.curatedRequest.create.mockResolvedValue({ id: "c1" });
  email.sendOperatorAlert.mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

const statusWrite = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls[0]?.[0].data;

describe("classifyRecipient", () => {
  it.each([null, "", "   ", "not-an-email"])("treats %j as missing", (v) => {
    expect(classifyRecipient(v)).toBe("missing");
  });
  it.each(["v1@vendors.shaadisetu.test", "a@x.example", "a@x.invalid", "a@example.com", "a@localhost"])(
    "treats %s as undeliverable",
    (v) => expect(classifyRecipient(v)).toBe("undeliverable"),
  );
  it("accepts a normal address", () => {
    expect(classifyRecipient("studio@realvendor.in")).toBe("ok");
  });
});

describe("notifyVendorOfEnquiry", () => {
  it("records sent and returns true", async () => {
    email.sendNewEnquiryEmail.mockResolvedValue(undefined);
    await expect(notifyVendorOfEnquiry("e1", "v1", data)).resolves.toBe(true);
    expect(statusWrite(db.enquiry.update)).toMatchObject({ notifyStatus: "sent", notifyError: null });
    expect(email.sendOperatorAlert).not.toHaveBeenCalled();
  });

  it("records a failed send and alerts the operator", async () => {
    email.sendNewEnquiryEmail.mockRejectedValue(new Error("domain not verified"));
    await expect(notifyVendorOfEnquiry("e1", "v1", data)).resolves.toBe(false);
    expect(statusWrite(db.enquiry.update)).toMatchObject({
      notifyStatus: "failed",
      notifyError: "domain not verified",
    });
    expect(email.sendOperatorAlert).toHaveBeenCalledOnce();
  });

  it("records not_configured", async () => {
    email.sendNewEnquiryEmail.mockRejectedValue(new EmailNotConfiguredError("Email is not configured"));
    await expect(notifyVendorOfEnquiry("e1", "v1", data)).resolves.toBe(false);
    expect(statusWrite(db.enquiry.update)).toMatchObject({ notifyStatus: "not_configured" });
  });

  it("does not try to send to a vendor with no deliverable address", async () => {
    db.vendor.findUnique.mockResolvedValue({ name: "Demo", email: "v1@vendors.shaadisetu.test" });
    await expect(notifyVendorOfEnquiry("e1", "v1", data)).resolves.toBe(false);
    expect(email.sendNewEnquiryEmail).not.toHaveBeenCalled();
    expect(statusWrite(db.enquiry.update)).toMatchObject({ notifyStatus: "no_recipient" });
  });

  it("gives up on a hung send", async () => {
    vi.useFakeTimers();
    email.sendNewEnquiryEmail.mockReturnValue(new Promise(() => {}));
    const p = notifyVendorOfEnquiry("e1", "v1", data);
    await vi.advanceTimersByTimeAsync(10_000);
    await expect(p).resolves.toBe(false);
    expect(statusWrite(db.enquiry.update)).toMatchObject({ notifyStatus: "failed" });
  });

  it("never throws, even if recording the status fails", async () => {
    db.vendor.findUnique.mockRejectedValue(new Error("db down"));
    db.enquiry.update.mockRejectedValue(new Error("db down"));
    await expect(notifyVendorOfEnquiry("e1", "v1", data)).resolves.toBe(false);
  });
});

describe("submitCuratedRequest", () => {
  it("stores the request before sending, then marks it sent", async () => {
    const order: string[] = [];
    db.curatedRequest.create.mockImplementation(async () => (order.push("store"), { id: "c1" }));
    email.sendCuratedRequestEmail.mockImplementation(async () => void order.push("send"));
    await expect(submitCuratedRequest(curated)).resolves.toEqual({ saved: true, delivered: true });
    expect(order).toEqual(["store", "send"]);
    expect(statusWrite(db.curatedRequest.update)).toMatchObject({ notifyStatus: "sent" });
  });

  it("keeps the request and reports it undelivered when the send fails", async () => {
    email.sendCuratedRequestEmail.mockRejectedValue(new Error("boom"));
    await expect(submitCuratedRequest(curated)).resolves.toEqual({ saved: true, delivered: false });
    expect(statusWrite(db.curatedRequest.update)).toMatchObject({ notifyStatus: "failed", notifyError: "boom" });
  });

  it("still delivers by email if storing fails", async () => {
    db.curatedRequest.create.mockRejectedValue(new Error("db down"));
    email.sendCuratedRequestEmail.mockResolvedValue(undefined);
    await expect(submitCuratedRequest(curated)).resolves.toEqual({ saved: false, delivered: true });
  });

  it("reports total loss when neither storing nor sending works", async () => {
    db.curatedRequest.create.mockRejectedValue(new Error("db down"));
    email.sendCuratedRequestEmail.mockRejectedValue(new Error("boom"));
    await expect(submitCuratedRequest(curated)).resolves.toEqual({ saved: false, delivered: false });
  });
});
