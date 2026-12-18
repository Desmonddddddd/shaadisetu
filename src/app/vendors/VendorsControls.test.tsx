import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  params: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  useSearchParams: () => nav.params,
}));

import { VendorsControls } from "./VendorsControls";

const cities = [
  { id: "delhi", name: "New Delhi" },
  { id: "mumbai", name: "Mumbai" },
];
const categories = [
  { id: "decor", name: "Decor & Setup" },
  { id: "catering", name: "Catering & Food" },
];

function setup(over: Partial<React.ComponentProps<typeof VendorsControls>> = {}) {
  const props = {
    cities,
    categories,
    initialQuery: "",
    initialCity: "",
    initialCategory: "",
    totalCount: 90,
    ...over,
  };
  const utils = render(<VendorsControls {...props} />);
  return { ...utils, props };
}

beforeEach(() => {
  vi.useFakeTimers();
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.params = new URLSearchParams();
});

const flush = () => act(() => void vi.advanceTimersByTime(400));

describe("VendorsControls", () => {
  it("shows the real total it is given", () => {
    setup({ totalCount: 90 });
    expect(screen.getByText("90")).toBeInTheDocument();
  });

  it("does not rewrite the URL on first render", () => {
    setup();
    flush();
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });

  it("selecting a city pushes it to the URL (so Back works) and drops the page param", () => {
    nav.params = new URLSearchParams("page=3&category=decor");
    setup({ initialCategory: "decor" });
    fireEvent.click(screen.getByText("All cities"));
    fireEvent.click(screen.getByText("Mumbai"));
    flush();
    expect(nav.push).toHaveBeenCalledTimes(1);
    expect(nav.push.mock.calls[0][0]).toBe("/vendors?category=decor&city=mumbai");
  });

  it("selecting a category works the same way", () => {
    setup();
    fireEvent.click(screen.getByText("All categories"));
    fireEvent.click(screen.getByText("Catering & Food"));
    flush();
    expect(nav.push.mock.calls[0][0]).toBe("/vendors?category=catering");
  });

  it("typing replaces rather than pushes history entries", () => {
    setup();
    fireEvent.change(screen.getByPlaceholderText(/search photographers/i), { target: { value: "photo" } });
    flush();
    expect(nav.replace).toHaveBeenCalledWith("/vendors?q=photo", { scroll: false });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("Clear resets every control and goes back to /vendors", () => {
    nav.params = new URLSearchParams("q=photo&city=mumbai");
    setup({ initialQuery: "photo", initialCity: "mumbai" });
    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    flush();
    expect(nav.push.mock.calls.at(-1)?.[0]).toBe("/vendors");
    expect((screen.getByPlaceholderText(/search photographers/i) as HTMLInputElement).value).toBe("");
  });

  it("follows the URL when the browser Back button changes the filters", () => {
    nav.params = new URLSearchParams("city=mumbai");
    const { rerender, props } = setup({ initialCity: "mumbai" });
    expect(screen.getByText("Mumbai")).toBeInTheDocument();
    // Back: server re-renders the page with the previous URL's filters.
    nav.params = new URLSearchParams("q=band");
    rerender(<VendorsControls {...props} initialCity="" initialQuery="band" />);
    flush();
    expect((screen.getByPlaceholderText(/search photographers/i) as HTMLInputElement).value).toBe("band");
    expect(screen.getByText("All cities")).toBeInTheDocument();
    // and it must not push the stale state back into the URL
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.replace).not.toHaveBeenCalled();
  });
});
