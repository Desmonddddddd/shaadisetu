// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const send = vi.fn();
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

const enquiry = {
  name: "Priya",
  phone: "9876543210",
  eventDate: "2099-12-31",
  eventType: "wedding",
  requirements: "Two day photography.",
};
const vendor = { email: "studio@realvendor.in", name: "Studio" };
const curated = { name: "Priya", email: "p@gmail.com", message: "Need a venue in Jaipur." };

beforeEach(() => {
  vi.resetModules();
  send.mockReset();
  send.mockResolvedValue({ data: { id: "1" }, error: null });
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("CURATED_INBOX", "ops@example.org");
});
afterEach(() => vi.unstubAllEnvs());

describe("email send functions resolve only when Resend accepted the message", () => {
  it("rejects when the API key is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const m = await import("./email");
    await expect(m.sendNewEnquiryEmail(vendor, enquiry)).rejects.toThrow(/not configured/i);
    await expect(m.sendCuratedRequestEmail(curated)).rejects.toThrow(/not configured/i);
  });

  it("rejects when Resend returns an error object", async () => {
    send.mockResolvedValue({ data: null, error: { name: "validation_error", message: "domain not verified" } });
    const m = await import("./email");
    await expect(m.sendNewEnquiryEmail(vendor, enquiry)).rejects.toThrow(/domain not verified/);
    await expect(m.sendCuratedRequestEmail(curated)).rejects.toThrow(/domain not verified/);
  });

  it("does not send curated requests to an unconfirmed default inbox", async () => {
    vi.stubEnv("CURATED_INBOX", "");
    const m = await import("./email");
    await expect(m.sendCuratedRequestEmail(curated)).rejects.toThrow(/not configured/i);
    expect(send).not.toHaveBeenCalled();
  });

  it("resolves when Resend accepts", async () => {
    const m = await import("./email");
    await expect(m.sendNewEnquiryEmail(vendor, enquiry)).resolves.toBeUndefined();
    await expect(m.sendCuratedRequestEmail(curated)).resolves.toBeUndefined();
    expect(send).toHaveBeenCalledTimes(2);
  });
});
