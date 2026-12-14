import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VendorRowCard } from "./VendorRowCard";
import { makeVendor } from "@/test/fixtures";
import { CompareProvider } from "@/context/CompareContext";

// The real button pulls in a server action (and next-auth with it).
vi.mock("@/components/account/SaveButton", () => ({ SaveButton: () => null }));

const v = makeVendor();

function renderCard(vendor = v) {
  return render(
    <CompareProvider>
      <VendorRowCard vendor={vendor} />
    </CompareProvider>,
  );
}

describe("VendorRowCard", () => {
  it("shows name and price", () => {
    renderCard();
    expect(screen.getByText(v.name)).toBeInTheDocument();
    expect(screen.getByText(v.priceRange)).toBeInTheDocument();
  });

  it("shows no rating or review count", () => {
    renderCard();
    expect(screen.queryByText(/reviews/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/★/)).not.toBeInTheDocument();
  });

  it("labels a seeded demo vendor as a sample listing", () => {
    renderCard();
    expect(screen.getByText("Sample listing")).toBeInTheDocument();
  });

  it("does not label a vendor that did not come from the seed", () => {
    renderCard(makeVendor({ id: "cmb1x9k2p0000" }));
    expect(screen.queryByText("Sample listing")).not.toBeInTheDocument();
  });

  it("toggles compare on button click", async () => {
    const user = userEvent.setup();
    renderCard();
    const btn = screen.getByRole("button", { name: /compare/i });
    await user.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
  });
});
