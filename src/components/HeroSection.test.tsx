import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/db", () => ({
  db: {
    city: { findMany: vi.fn().mockResolvedValue([{ id: "patiala", name: "Patiala", state: "Punjab" }]) },
    category: { findMany: vi.fn().mockResolvedValue([{ id: "photography", name: "Photography" }]) },
  },
}));

import HeroSection from "./HeroSection";

describe("HeroSection search", () => {
  it("is a GET form to /vendors with a keyword box, city, category and a submit button", async () => {
    const ui = await HeroSection();
    const { container } = render(ui);
    const form = container.querySelector("form")!;
    expect(form.getAttribute("action")).toBe("/vendors");
    expect(form.getAttribute("method")).toBe("get");
    expect(screen.getByLabelText("Search vendors").getAttribute("name")).toBe("q");
    expect(screen.getByLabelText("City").getAttribute("name")).toBe("city");
    expect(screen.getByLabelText("Category").getAttribute("name")).toBe("category");
    const btn = screen.getByRole("button", { name: /search/i });
    expect(btn.getAttribute("type")).toBe("submit");
    // an Enter keypress in the keyword box submits because it is inside the form with a submit button
    expect(form.contains(screen.getByLabelText("Search vendors"))).toBe(true);
  });

  it("states honestly what the site is, with no invented numbers", async () => {
    const { container } = render(await HeroSection());
    const text = container.textContent ?? "";
    expect(text).toMatch(/early access/i);
    expect(text).toMatch(/Chandigarh, Patiala, Saharanpur, Amritsar/);
    expect(text).not.toMatch(/\d[\d,]*\+/);
  });
});
