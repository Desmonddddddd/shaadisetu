// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const db = vi.hoisted(() => ({
  enquiry: { findFirst: vi.fn(), updateMany: vi.fn() },
}));
const revalidatePath = vi.hoisted(() =>
  vi.fn(() => {
    // What Next does when this is called while rendering.
    throw new Error("revalidatePath during render is unsupported");
  }),
);
vi.mock("@/lib/db", () => ({ db }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/auth/session", () => ({
  requireVendorSession: vi.fn(async () => ({ accountId: "a1", vendorId: "v1" })),
}));

import EnquiryDetail from "./page";

const enquiry = {
  id: "e1",
  vendorId: "v1",
  name: "Priya",
  phone: "9876543210",
  eventDate: "2099-12-31",
  eventType: "wedding",
  requirements: "Two day wedding.",
  status: "new",
  createdAt: new Date("2026-01-01"),
  readAt: null as Date | null,
};
const open = () => EnquiryDetail({ params: Promise.resolve({ id: "e1" }) });

beforeEach(() => vi.clearAllMocks());

describe("enquiry detail page", () => {
  it("opens an unread enquiry and marks it read for the owning vendor only", async () => {
    db.enquiry.findFirst.mockResolvedValue({ ...enquiry });
    await expect(open()).resolves.toBeTruthy();
    expect(db.enquiry.updateMany).toHaveBeenCalledWith({
      where: { id: "e1", vendorId: "v1", readAt: null },
      data: { readAt: expect.any(Date) },
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("writes nothing when the enquiry is already read", async () => {
    db.enquiry.findFirst.mockResolvedValue({ ...enquiry, readAt: new Date() });
    await open();
    expect(db.enquiry.updateMany).not.toHaveBeenCalled();
  });
});
