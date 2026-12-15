// @vitest-environment node
import { describe, it, expect, vi } from "vitest";

const send = vi.hoisted(() => vi.fn(async () => ({ data: { id: "x" }, error: null })));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));
vi.stubEnv("RESEND_API_KEY", "test-key");

import { sendNewEnquiryEmail } from "./email";

describe("sendNewEnquiryEmail", () => {
  it("escapes everything a visitor or vendor typed", async () => {
    const attack = '<a href="https://evil.example">Verify</a>';
    await sendNewEnquiryEmail(
      { email: "vendor@studio.in", name: "<img src=x>" },
      {
        name: attack,
        phone: "9876543210",
        eventDate: "2099-12-31 (<b>urgent</b>)",
        eventType: "wedding",
        requirements: `${attack} & "more"`,
      },
    );

    const { html } = (send.mock.calls[0] as unknown as [{ html: string }])[0];
    expect(html).not.toMatch(/<a |<img|<b>/);
    expect(html).toContain("&lt;a href=&quot;https://evil.example&quot;&gt;");
    expect(html).toContain("&amp; &quot;more&quot;");
  });
});
