import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

// Guards against invented trust claims creeping back into public copy.
const ROOT = path.resolve(__dirname, "..");
const SKIP = [
  /\.test\.tsx?$/,
  /[\\/]generated[\\/]/,
  /saathi-knowledge\.ts$/, // tells the bot what NOT to say
  /saathi-tools\.ts$/,
  /[\\/]stories[\\/]|stories-data|diaries/, // hidden behind FEATURES.stories
  /[\\/]astro[\\/]|[\\/]discover[\\/]|api[\\/]discover|DiscoverFlow|lib[\\/]discover|prokerala/, // hidden behind flags
  /[\\/]data[\\/]blogs\.ts$/,
];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|css)$/.test(name) && !SKIP.some((r) => r.test(p))) out.push(p);
  }
  return out;
}

const BANNED: [RegExp, string][] = [
  [/\d[\d,]{2,}\+\s*(verified\s+)?(vendors|couples|weddings|cities)/i, "invented scale number"],
  [/\b(hand-?vetted|trusted by|happy couples|couples served)\b/i, "invented trust claim"],
  [/secure payments?/i, "payments do not exist"],
  [/Sponsored/, "no sponsors exist"],
  [/Pvt\.? ?Ltd/i, "company entity not confirmed"],
  [/picked from the panchang/i, "dates are a manual list"],
  [/Atelier|Stories By Joseph|Memorabilia by Gautam|HDFC|ICICI|Bajaj/i, "named real business"],
];

describe("public copy has no invented claims", () => {
  const files = walk(ROOT);
  it("scans a meaningful number of files", () => expect(files.length).toBeGreaterThan(50));
  for (const [re, why] of BANNED) {
    it(`no match for ${re} (${why})`, () => {
      const hits = files.filter((f) => re.test(readFileSync(f, "utf8"))).map((f) => path.relative(ROOT, f));
      expect(hits).toEqual([]);
    });
  }
});
