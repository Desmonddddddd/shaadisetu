import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const nav = vi.hoisted(() => ({ replace: vi.fn(), params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace }),
  useSearchParams: () => nav.params,
  usePathname: () => "/vendors/mumbai/photography",
}));
vi.mock("@/context/CompareContext", () => ({
  useCompare: () => ({ has: () => false, add: () => {}, remove: () => {} }),
}));
vi.mock("@/components/account/SaveButton", () => ({ SaveButton: () => null }));

import { VendorListingFilters } from "./VendorListingFilters";
import { VendorListingResults } from "./VendorListingResults";
import type { Vendor } from "@/types/vendor";

const mk = (id: string, priceRange: string): Vendor =>
  ({
    id, name: `Vendor ${id}`, priceRange, tags: [], city: { name: "Mumbai" }, categoryId: "photography",
    coverImage: null, description: "d", rating: 0, reviewCount: 0, verified: false,
    yearsExperience: 1, email: null, cityId: "mumbai", moderationState: "live",
    createdAt: new Date(), updatedAt: new Date(),
  }) as unknown as Vendor;

beforeEach(() => {
  nav.replace.mockReset();
  nav.params = new URLSearchParams();
});

describe("listing filters actually filter", () => {
  it("offers a Budget filter and writes it to the URL", () => {
    render(
      <VendorListingFilters cityName="Mumbai" categoryName="Photography" budgetOptions={["₹1-3 Lakh", "₹2-5 Lakh"]} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /budget/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: "₹2-5 Lakh" }));
    expect(nav.replace).toHaveBeenCalledWith("/vendors/mumbai/photography?budget=%E2%82%B92-5+Lakh");
  });

  it("budget in the URL narrows the results and Clear offers a way out", () => {
    nav.params = new URLSearchParams("budget=₹2-5 Lakh");
    render(<VendorListingResults vendors={[mk("a", "₹1-3 Lakh"), mk("b", "₹2-5 Lakh")]} />);
    expect(screen.getByText("Vendor b")).toBeInTheDocument();
    expect(screen.queryByText("Vendor a")).not.toBeInTheDocument();
    expect(screen.getByText(/showing 1 of 2/i)).toBeInTheDocument();
  });

  it("the date filter hides vendors booked on that date", () => {
    nav.params = new URLSearchParams("date=2027-02-14");
    render(
      <VendorListingResults vendors={[mk("a", "₹1-3 Lakh"), mk("b", "₹2-5 Lakh")]} unavailableIds={["a"]} />,
    );
    expect(screen.queryByText("Vendor a")).not.toBeInTheDocument();
    expect(screen.getByText("Vendor b")).toBeInTheDocument();
  });

  it("shows an empty state with a clear button when filters remove everything", () => {
    nav.params = new URLSearchParams("budget=₹5 Lakh+");
    render(<VendorListingResults vendors={[mk("a", "₹1-3 Lakh")]} />);
    expect(screen.getByText(/no vendors match your filters/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(nav.replace).toHaveBeenCalledWith("/vendors/mumbai/photography");
  });
});
