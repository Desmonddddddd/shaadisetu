import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const nav = vi.hoisted(() => ({ push: vi.fn(), params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  useSearchParams: () => nav.params,
}));

import { SearchFacets } from "./SearchFacets";
import { SearchBar } from "./SearchBar";

const props = {
  cities: [{ id: "mumbai", name: "Mumbai", state: "MH" }],
  categories: [{ id: "decor", name: "Decor & Setup" }],
  priceRanges: ["₹1-3 Lakh", "₹2-5 Lakh"],
};

beforeEach(() => {
  nav.push.mockReset();
  nav.params = new URLSearchParams();
});

describe("SearchFacets", () => {
  it("picking a category goes to page 1 of the new filter", () => {
    nav.params = new URLSearchParams("q=photo&page=3");
    render(<SearchFacets {...props} current={{}} />);
    fireEvent.change(screen.getAllByRole("combobox")[0], { target: { value: "decor" } });
    expect(nav.push).toHaveBeenCalledWith("/search?q=photo&category=decor");
  });

  it("picking a price range filters, and clearing it removes it", () => {
    nav.params = new URLSearchParams("price=%E2%82%B91-3+Lakh");
    render(<SearchFacets {...props} current={{ price: "₹1-3 Lakh" }} />);
    fireEvent.click(screen.getByLabelText("₹2-5 Lakh"));
    expect(nav.push.mock.calls[0][0]).toContain("price=%E2%82%B92-5+Lakh");
    fireEvent.click(screen.getByRole("button", { name: "clear" }));
    expect(nav.push.mock.calls[1][0]).toBe("/search");
  });

  it("Clear filters keeps the search text", () => {
    nav.params = new URLSearchParams("q=photo&city=mumbai&category=decor");
    render(<SearchFacets {...props} current={{ city: "mumbai", category: "decor" }} />);
    fireEvent.click(screen.getByRole("button", { name: /clear filters/i }));
    expect(nav.push).toHaveBeenCalledWith("/search?q=photo");
  });
});

describe("SearchBar", () => {
  it("submitting keeps facets, drops the page, and an empty query is removed", () => {
    nav.params = new URLSearchParams("city=mumbai&page=2&q=old");
    render(<SearchBar initialQuery="old" />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    fireEvent.submit(screen.getByRole("button", { name: "Search" }));
    expect(nav.push).toHaveBeenCalledWith("/search?city=mumbai");
  });
});
