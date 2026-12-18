// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const getOptionalVendorSession = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth/session", () => ({ getOptionalVendorSession }));

import VendorPendingPage from "./page";

beforeEach(() => vi.resetAllMocks());
const html = async () => renderToStaticMarkup(await VendorPendingPage());

describe("vendor pending page", () => {
  it("shows the normal text while pending", async () => {
    getOptionalVendorSession.mockResolvedValue({ accountId: "a", vendorId: null, status: "pending" });
    const h = await html();
    expect(h).toContain("Account pending review");
    expect(h).not.toContain("wa.me");
  });
  it("shows a distinct message with a WhatsApp link when rejected", async () => {
    getOptionalVendorSession.mockResolvedValue({ accountId: "a", vendorId: null, status: "rejected" });
    const h = await html();
    expect(h).toContain("Application not approved");
    expect(h).toContain("https://wa.me/");
  });
});
