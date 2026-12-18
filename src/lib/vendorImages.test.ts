import { describe, it, expect } from "vitest";
import { categories } from "@/data/categories";
import {
  VENDOR_IMAGE_POOLS,
  pickCategoryImage,
  resolveCover,
  resolvePortfolio,
  stableHash,
  unsplashUrl,
} from "./vendorImages";
import type { PortfolioImage } from "@/types/vendor";

const upload = (vendorId: string): PortfolioImage => ({
  id: "u1",
  vendorId,
  url: "https://abc.public.blob.vercel-storage.com/real.jpg",
  caption: "Real work",
  eventType: "wedding",
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe("vendor image library", () => {
  it("has a pool of 8-12 photos for every category", () => {
    for (const c of categories) {
      const pool = VENDOR_IMAGE_POOLS[c.id];
      expect(pool, c.id).toBeDefined();
      expect(pool.length, c.id).toBeGreaterThanOrEqual(8);
      expect(pool.length, c.id).toBeLessThanOrEqual(12);
    }
  });

  it("has well formed ids, alt text and credits, with no duplicates inside a pool", () => {
    for (const [cat, pool] of Object.entries(VENDOR_IMAGE_POOLS)) {
      const seen = new Set<string>();
      for (const img of pool) {
        expect(img.id, cat).toMatch(/^\d{10,}-[0-9a-f]{12}$/);
        expect(img.alt.length, cat).toBeGreaterThan(5);
        expect(img.photographer.length, cat).toBeGreaterThan(1);
        expect(seen.has(img.id), `${cat} duplicate ${img.id}`).toBe(false);
        seen.add(img.id);
        const url = new URL(unsplashUrl(img.id, 640));
        expect(url.protocol).toBe("https:");
        expect(url.hostname).toBe("images.unsplash.com");
        expect(url.searchParams.get("w")).toBe("640");
      }
    }
  });

  it("picks deterministically and spreads vendors across the pool", () => {
    const a = pickCategoryImage("catering", "v12");
    expect(pickCategoryImage("catering", "v12")).toEqual(a);
    const ids = new Set<string>();
    for (let i = 1; i <= 90; i++) ids.add(pickCategoryImage("decor", `v${i}`)!.id);
    expect(ids.size).toBeGreaterThan(5);
    expect(stableHash("v1")).toBe(stableHash("v1"));
  });

  it("returns null for an unknown category", () => {
    expect(pickCategoryImage("nope", "v1")).toBeNull();
    expect(resolveCover({ id: "v1", categoryId: "nope", coverImage: null })).toBeNull();
  });

  it("prefers subcategory-matched photos when available", () => {
    const img = pickCategoryImage("catering", "v5", "wedding-cakes")!;
    const pool = VENDOR_IMAGE_POOLS.catering.filter((i) => i.subs?.includes("wedding-cakes"));
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.map((i) => i.id)).toContain(img.id);
    // unknown subcategory falls back to the whole category
    expect(pickCategoryImage("catering", "v5", "no-such-sub")).not.toBeNull();
  });

  it("keeps a vendor's own cover over the fallback", () => {
    const r = resolveCover({ id: "v1", name: "X", categoryId: "decor", coverImage: "https://x.test/a.jpg" })!;
    expect(r.url).toBe("https://x.test/a.jpg");
    expect(r.isFallback).toBe(false);
  });

  it("falls back to a category photo when there is no cover", () => {
    const r = resolveCover({ id: "v1", categoryId: "decor", coverImage: null })!;
    expect(r.isFallback).toBe(true);
    expect(r.url).toContain("images.unsplash.com/photo-");
    expect(r.alt.length).toBeGreaterThan(5);
  });
});

describe("resolvePortfolio", () => {
  it("replaces the gallery of sample vendors with category photos", () => {
    const out = resolvePortfolio({ id: "v7", categoryId: "catering" }, []);
    expect(out.length).toBe(6);
    const pool = new Set(VENDOR_IMAGE_POOLS.catering.map((i) => unsplashUrl(i.id, 900)));
    for (const img of out) expect(pool.has(img.url)).toBe(true);
    expect(new Set(out.map((i) => i.url)).size).toBe(6);
    expect(resolvePortfolio({ id: "v7", categoryId: "catering" }, [])).toEqual(out);
  });

  it("never overrides a real vendor's uploads", () => {
    const mine = [upload("clx9real")];
    expect(resolvePortfolio({ id: "clx9real", categoryId: "catering" }, mine)).toBe(mine);
    expect(resolvePortfolio({ id: "clx9real", categoryId: "catering" }, [])).toEqual([]);
  });
});
