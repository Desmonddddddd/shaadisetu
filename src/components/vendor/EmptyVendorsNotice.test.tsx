import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EmptyVendorsNotice } from "./EmptyVendorsNotice";

describe("EmptyVendorsNotice", () => {
  it("is honest and links to WhatsApp with what the visitor wanted", () => {
    render(<EmptyVendorsNotice cityName="Patna" categoryName="Catering" />);
    expect(screen.getByText(/No vendors listed here yet/)).toBeTruthy();
    const a = screen.getByRole("link", { name: /WhatsApp/i }) as HTMLAnchorElement;
    expect(a.href.startsWith("https://wa.me/917310815050?text=")).toBe(true);
    expect(decodeURIComponent(a.href)).toContain("Catering in Patna");
  });
});
