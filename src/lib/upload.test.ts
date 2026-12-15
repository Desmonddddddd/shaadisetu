// @vitest-environment node
import { describe, it, expect, vi, afterEach } from "vitest";
import { isUploadConfigured, isOwnBlobUrl, portfolioPathname } from "./upload";

afterEach(() => vi.unstubAllEnvs());

const base = "https://teststore.public.blob.vercel-storage.com";

describe("upload helpers", () => {
  it("is configured only with a well formed token", () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    expect(isUploadConfigured()).toBe(false);
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_TestStore_secret");
    expect(isUploadConfigured()).toBe(true);
  });

  it("builds a safe pathname under the vendor's folder", () => {
    expect(portfolioPathname("v1", "My Photo (1).JPG")).toBe("portfolio/v1/my-photo-1-.jpg");
    expect(portfolioPathname("v1", "../../x.png")).toBe("portfolio/v1/x.png");
    expect(portfolioPathname("v1", "शादी")).toBe("portfolio/v1/photo");
  });

  it("accepts only this vendor's files in our own store", () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_TestStore_secret");
    expect(isOwnBlobUrl(`${base}/portfolio/v1/a.jpg`, "v1")).toBe(true);
    for (const bad of [
      `${base}/portfolio/v2/a.jpg`,
      `${base}/portfolio/v1/../v2/a.jpg`,
      "https://otherstore.public.blob.vercel-storage.com/portfolio/v1/a.jpg",
      "https://teststore.public.blob.vercel-storage.com.evil.in/portfolio/v1/a.jpg",
      "http://teststore.public.blob.vercel-storage.com/portfolio/v1/a.jpg",
      "https://images.unsplash.com/portfolio/v1/a.jpg",
      "not a url",
    ]) {
      expect(isOwnBlobUrl(bad, "v1"), bad).toBe(false);
    }
  });
});
