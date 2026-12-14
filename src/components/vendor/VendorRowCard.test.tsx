import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VendorRowCard } from "./VendorRowCard";
import { makeVendor } from "@/test/fixtures";
import { CompareProvider } from "@/context/CompareContext";

// The card contains SaveButton, which needs the app router and a server action.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/actions/saved", () => ({ toggleSaveVendor: vi.fn() }));

const v = makeVendor();

function renderCard() {
  return render(
    <CompareProvider>
      <VendorRowCard vendor={v} />
    </CompareProvider>,
  );
}

describe("VendorRowCard", () => {
  it("shows name, rating, and price", () => {
    renderCard();
    expect(screen.getByText(v.name)).toBeInTheDocument();
    expect(screen.getByText(v.priceRange)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(v.rating.toString()))).toBeInTheDocument();
  });

  it("toggles compare on button click", async () => {
    const user = userEvent.setup();
    renderCard();
    const btn = screen.getByRole("button", { name: /compare/i });
    await user.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
  });
});
