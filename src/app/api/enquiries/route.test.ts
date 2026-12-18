import { describe, it, expect, vi } from "vitest";

const { createEnquiry, notify } = vi.hoisted(() => ({ createEnquiry: vi.fn(), notify: vi.fn() }));
vi.mock("@/lib/queries/enquiries", async () => {
  const actual = await vi.importActual<typeof import("@/lib/queries/enquiries")>("@/lib/queries/enquiries");
  return { ...actual, createEnquiry };
});
vi.mock("@/lib/leads", () => ({ notifyVendorOfEnquiry: notify }));
vi.mock("@/lib/auth/session", () => ({ getOptionalUserSession: async () => null }));

import { VendorUnavailableError } from "@/lib/queries/enquiries";
import { POST } from "./route";

describe("POST /api/enquiries to a hidden vendor", () => {
  it("is rejected and nobody is notified", async () => {
    createEnquiry.mockRejectedValue(new VendorUnavailableError());
    const res = await POST(
      new Request("http://test/api/enquiries", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "9.9.9.9" },
        body: JSON.stringify({
          vendorId: "hidden-1",
          name: "Priya",
          phone: "9876543210",
          eventDate: "2099-12-31",
          eventType: "wedding",
          requirements: "Need photography for a 2-day wedding.",
        }),
      }),
    );
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toMatch(/vendor/i);
    expect(notify).not.toHaveBeenCalled();
  });
});
