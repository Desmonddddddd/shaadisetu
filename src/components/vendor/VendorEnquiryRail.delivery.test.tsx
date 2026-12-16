import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { VendorEnquiryRail } from "./VendorEnquiryRail";
import type { Vendor } from "@/types/vendor";

const vendor = { id: "ven_studio01", name: "Studio" } as Vendor;

function send(vendorNotified: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, id: "e1", vendorNotified }), { status: 201 }),
    ),
  );
  render(<VendorEnquiryRail vendor={vendor} />);
  const set = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  set(/name/i, "Priya");
  set(/phone/i, "9876543210");
  set(/event date/i, "2099-12-31");
  set(/requirements/i, "Two day wedding photography.");
  fireEvent.click(screen.getByRole("button", { name: /send enquiry/i }));
}

describe("enquiry confirmation", () => {
  it("says the vendor was not notified when the email did not go out", async () => {
    send(false);
    expect(await screen.findByText(/could not notify Studio/i)).toBeInTheDocument();
    expect(screen.queryByText(/we.ve sent your enquiry/i)).not.toBeInTheDocument();
  });

  it("says sent when the vendor was emailed", async () => {
    send(true);
    expect(await screen.findByText(/we.ve sent your enquiry/i)).toBeInTheDocument();
  });
});
