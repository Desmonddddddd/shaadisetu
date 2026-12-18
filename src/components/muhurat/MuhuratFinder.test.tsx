import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MuhuratFinder } from "./MuhuratFinder";
import { upcomingMuhurats, todayInIndia, MUHURAT_DATES } from "@/lib/muhurat-data";

afterEach(() => vi.useRealTimers());

describe("muhurat dates are honest", () => {
  it("upcomingMuhurats drops dates that have passed and keeps today", () => {
    const list = upcomingMuhurats("2026-12-19");
    expect(list.every((m) => m.date >= "2026-12-19")).toBe(true);
    expect(list.some((m) => m.date === "2026-12-19")).toBe(true);
    expect(list.some((m) => m.date === "2026-12-13")).toBe(false);
    expect(list.length).toBeLessThan(MUHURAT_DATES.length);
  });

  it("uses the Indian calendar date", () => {
    // 20:00 UTC on 18 Dec is already 19 Dec in India
    expect(todayInIndia(new Date("2026-12-18T20:00:00Z"))).toBe("2026-12-19");
  });

  it("finder shows no past dates, the indicative label and the Kharmas note, and no Panchang claim", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-18T06:00:00Z"));
    const { container } = render(<MuhuratFinder />);
    const text = container.textContent ?? "";
    expect(text).toMatch(/Indicative, please confirm with your pandit or a current panchang/);
    expect(text).toMatch(/Kharmas or Adhik Maas are generally avoided/);
    expect(text).not.toMatch(/Picked from the Panchang/i);
    expect(text).not.toMatch(/June 2026|May 2026|November 2026/);
    expect(screen.getAllByText(/Indicative, confirm with your pandit/).length).toBeGreaterThan(0);
  });
});
