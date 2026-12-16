// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const blob = vi.hoisted(() => ({ head: vi.fn(), del: vi.fn() }));
const db = vi.hoisted(() => ({
  portfolioImage: {
    count: vi.fn(),
    create: vi.fn(),
    findFirst: vi.fn(),
    deleteMany: vi.fn(),
  },
  vendor: { update: vi.fn(), updateMany: vi.fn() },
}));
vi.mock("@vercel/blob", () => blob);
vi.mock("@/lib/db", () => ({ db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({
  requireVendorSession: vi.fn().mockResolvedValue({ accountId: "a1", vendorId: "v1" }),
}));

import { requireVendorSession } from "@/lib/auth/session";
import { addPortfolioImage, deletePortfolioImage, setCoverImage } from "./portfolio";

const url = "https://teststore.public.blob.vercel-storage.com/portfolio/v1/a-x1.jpg";

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_TestStore_secret");
  blob.head.mockResolvedValue({ url, contentType: "image/jpeg", size: 1000 });
  db.portfolioImage.count.mockResolvedValue(0);
  db.portfolioImage.findFirst.mockResolvedValue(null);
  db.portfolioImage.create.mockImplementation(async ({ data }) => ({ id: data.id, url: data.url }));
  vi.mocked(requireVendorSession).mockResolvedValue({ accountId: "a1", vendorId: "v1" });
});
afterEach(() => vi.unstubAllEnvs());

describe("addPortfolioImage", () => {
  it("saves the file the vendor actually uploaded", async () => {
    const res = await addPortfolioImage({ url });
    expect(res).toMatchObject({ ok: true, url });
    expect(db.portfolioImage.create.mock.calls[0][0].data).toMatchObject({ vendorId: "v1", url });
  });

  it.each([
    "https://images.unsplash.com/photo-1.jpg",
    "https://teststore.public.blob.vercel-storage.com/portfolio/v2/a.jpg",
  ])("rejects %s", async (bad) => {
    expect((await addPortfolioImage({ url: bad })).ok).toBe(false);
    expect(db.portfolioImage.create).not.toHaveBeenCalled();
  });

  it.each([
    { url, contentType: "image/svg+xml", size: 10 },
    { url, contentType: "image/jpeg", size: 9 * 1024 * 1024 },
  ])("rejects a stored file that breaks the limits: %o", async (meta) => {
    blob.head.mockResolvedValue(meta);
    expect((await addPortfolioImage({ url })).ok).toBe(false);
    expect(db.portfolioImage.create).not.toHaveBeenCalled();
  });

  it("fails visibly if the file is not in storage", async () => {
    blob.head.mockRejectedValue(new Error("not found"));
    expect((await addPortfolioImage({ url })).ok).toBe(false);
  });

  it("does not record the same file twice", async () => {
    db.portfolioImage.findFirst.mockResolvedValue({ id: "p1", url });
    expect(await addPortfolioImage({ url })).toEqual({ ok: true, id: "p1", url });
    expect(db.portfolioImage.create).not.toHaveBeenCalled();
  });

  it("enforces the portfolio limit", async () => {
    db.portfolioImage.count.mockResolvedValue(40);
    expect((await addPortfolioImage({ url })).ok).toBe(false);
  });
});

describe("deletePortfolioImage", () => {
  it("removes the row, the stored file and a cover pointing at it", async () => {
    db.portfolioImage.findFirst.mockResolvedValue({ url });
    await deletePortfolioImage("p1");
    expect(db.portfolioImage.deleteMany).toHaveBeenCalledWith({ where: { id: "p1", vendorId: "v1" } });
    expect(db.vendor.updateMany).toHaveBeenCalledWith({
      where: { id: "v1", coverImage: url },
      data: { coverImage: null },
    });
    expect(blob.del).toHaveBeenCalledWith(url);
  });

  it("does not try to delete files that are not ours", async () => {
    db.portfolioImage.findFirst.mockResolvedValue({ url: "https://images.unsplash.com/p.jpg" });
    await deletePortfolioImage("p1");
    expect(blob.del).not.toHaveBeenCalled();
  });
});

describe("setCoverImage", () => {
  it("only accepts an image from the vendor's own portfolio", async () => {
    await setCoverImage("https://evil.example.in/x.jpg");
    expect(db.vendor.update).not.toHaveBeenCalled();
    db.portfolioImage.findFirst.mockResolvedValue({ url });
    await setCoverImage(url);
    expect(db.vendor.update).toHaveBeenCalledWith({ where: { id: "v1" }, data: { coverImage: url } });
  });
});
