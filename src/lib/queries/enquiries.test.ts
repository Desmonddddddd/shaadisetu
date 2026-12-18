import { describe, it, expect, vi, beforeEach } from "vitest";

const { vendorFindFirst, enquiryCreate } = vi.hoisted(() => ({
  vendorFindFirst: vi.fn(),
  enquiryCreate: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  db: { vendor: { findFirst: vendorFindFirst }, enquiry: { create: enquiryCreate } },
}));

import { createEnquiry, VendorUnavailableError } from "./enquiries";

const input = {
  vendorId: "v1",
  name: "Priya",
  phone: "9876543210",
  eventDate: "2099-12-31",
  eventType: "wedding",
  requirements: "Need photography for a 2-day wedding.",
};

beforeEach(() => {
  vendorFindFirst.mockReset();
  enquiryCreate.mockReset();
});

describe("createEnquiry and moderation", () => {
  it("rejects an enquiry to a hidden or pending vendor and stores nothing", async () => {
    vendorFindFirst.mockResolvedValue(null);
    await expect(createEnquiry(input)).rejects.toBeInstanceOf(VendorUnavailableError);
    expect(vendorFindFirst.mock.calls[0][0].where).toEqual({ id: "v1", moderationState: "live" });
    expect(enquiryCreate).not.toHaveBeenCalled();
  });

  it("stores an enquiry to a live vendor", async () => {
    vendorFindFirst.mockResolvedValue({ id: "v1" });
    enquiryCreate.mockResolvedValue({ id: "e1" });
    await expect(createEnquiry(input)).resolves.toEqual({ id: "e1" });
  });
});
