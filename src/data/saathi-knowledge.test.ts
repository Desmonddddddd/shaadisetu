// @vitest-environment node
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { SAATHI_SITE_KNOWLEDGE, SAATHI_SYSTEM_PROMPT, MEMBERSHIP_PRICES } from "./saathi-knowledge";

const APP = path.resolve(__dirname, "../app");

function routePatterns(dir = APP, prefix = ""): RegExp[] {
  const out: RegExp[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name === "api") continue;
    const seg = entry.name.startsWith("[") ? "[^/]+" : entry.name.startsWith("(") ? "" : entry.name;
    const next = seg ? `${prefix}/${seg}` : prefix;
    if (fs.existsSync(path.join(dir, entry.name, "page.tsx"))) out.push(new RegExp(`^${next}$`));
    out.push(...routePatterns(path.join(dir, entry.name), next));
  }
  return out;
}

function mentionedPaths(text: string): string[] {
  const normalised = text.replace(/<[^>]+>/g, "x");
  const found = new Set<string>();
  for (const m of normalised.matchAll(/(?:^|[\s(:,])(\/[a-z][a-zA-Z0-9\-/]*)/g)) {
    found.add(m[1].replace(/\/$/, ""));
  }
  return [...found];
}

describe("SAATHI knowledge", () => {
  const routes = routePatterns();
  const paths = mentionedPaths(`${SAATHI_SITE_KNOWLEDGE}\n${SAATHI_SYSTEM_PROMPT}`);

  it("mentions a healthy number of pages", () => {
    expect(paths.length).toBeGreaterThan(30);
  });

  it.each(paths)("route %s exists in src/app", (p) => {
    expect(routes.some((r) => r.test(p)), `no page for ${p}`).toBe(true);
  });

  it("does not promote hidden or non-existent features", () => {
    const body = SAATHI_SITE_KNOWLEDGE.split("## Not available")[0] + SAATHI_SYSTEM_PROMPT.split("# Honesty")[0];
    for (const bad of ["/discover", "/astro", "/stories", "/client-diaries", "kundli", "horoscope"]) {
      expect(body.toLowerCase(), bad).not.toContain(bad);
    }
  });

  it("states the current membership prices", () => {
    expect(MEMBERSHIP_PRICES).toEqual({ free: "Free", pro: "₹1,499", elite: "₹2,999" });
    expect(SAATHI_SITE_KNOWLEDGE).toContain("₹1,499");
    expect(SAATHI_SITE_KNOWLEDGE).toContain("₹2,999");
    expect(SAATHI_SITE_KNOWLEDGE).not.toContain("₹999");
  });

  it("is generated from the data files", () => {
    expect(SAATHI_SITE_KNOWLEDGE).toContain("Venues & Locations");
    expect(SAATHI_SITE_KNOWLEDGE).toContain("/finance/insurance");
    expect(SAATHI_SITE_KNOWLEDGE).not.toContain("HDFC ERGO");
    expect(SAATHI_SITE_KNOWLEDGE).toContain("/functions/event/mehendi");
  });

  it("tells the model to hand over with the marker and to be honest about sample listings", () => {
    expect(SAATHI_SYSTEM_PROMPT).toContain("[[WHATSAPP]]");
    expect(SAATHI_SYSTEM_PROMPT).toMatch(/sample listings/i);
    expect(SAATHI_SITE_KNOWLEDGE).toMatch(/SAMPLE LISTINGS/);
  });
});
