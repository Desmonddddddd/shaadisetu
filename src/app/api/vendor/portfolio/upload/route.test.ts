// @vitest-environment node
// Uses the real @vercel/blob handleUpload: client tokens are signed locally.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const session = vi.hoisted(() => ({
  requireVendorSession: vi.fn(),
  UnauthorizedError: class extends Error {},
  ForbiddenError: class extends Error {},
}));
const db = vi.hoisted(() => ({ portfolioImage: { count: vi.fn() } }));
vi.mock("@/lib/auth/session", () => session);
vi.mock("@/lib/db", () => ({ db }));

import { getPayloadFromClientToken } from "@vercel/blob/client";
import { POST } from "./route";

const call = (pathname = "portfolio/v1/a.jpg", type = "blob.generate-client-token") =>
  POST(
    new Request("http://test/api/vendor/portfolio/upload", {
      method: "POST",
      body: JSON.stringify({ type, payload: { pathname, clientPayload: null, multipart: false } }),
    }),
  );

let vendor = 0;
beforeEach(() => {
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_TestStore_secret");
  // A fresh vendor id per test keeps the rate limiter out of the way.
  vendor += 1;
  session.requireVendorSession.mockReset();
  session.requireVendorSession.mockResolvedValue({ accountId: "a1", vendorId: `v${vendor}` });
  db.portfolioImage.count.mockReset();
  db.portfolioImage.count.mockResolvedValue(0);
});
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/vendor/portfolio/upload", () => {
  it("503 when storage is not configured", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
    expect((await call()).status).toBe(503);
  });

  it("401 without a vendor session", async () => {
    session.requireVendorSession.mockRejectedValue(new session.UnauthorizedError());
    expect((await call()).status).toBe(401);
  });

  it("403 for a vendor that is not active", async () => {
    session.requireVendorSession.mockRejectedValue(new session.ForbiddenError());
    expect((await call()).status).toBe(403);
  });

  it("refuses another vendor's folder", async () => {
    expect((await call("portfolio/someone-else/a.jpg")).status).toBe(400);
  });

  it("refuses when the portfolio is full", async () => {
    db.portfolioImage.count.mockResolvedValue(40);
    expect((await call(`portfolio/v${vendor}/a.jpg`)).status).toBe(400);
  });

  it("refuses other event types", async () => {
    expect((await call(`portfolio/v${vendor}/a.jpg`, "blob.upload-completed")).status).toBe(400);
  });

  it("issues a token limited to images up to 8MB", async () => {
    const res = await call(`portfolio/v${vendor}/a.jpg`);
    expect(res.status).toBe(200);
    const payload = getPayloadFromClientToken((await res.json()).clientToken);
    expect(payload).toMatchObject({
      pathname: `portfolio/v${vendor}/a.jpg`,
      allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
      maximumSizeInBytes: 8 * 1024 * 1024,
      addRandomSuffix: true,
    });
    expect(payload.validUntil).toBeLessThanOrEqual(Date.now() + 10 * 60 * 1000);
  });

  it("rate limits token requests per vendor", async () => {
    let last = 200;
    for (let i = 0; i < 31; i++) last = (await call(`portfolio/v${vendor}/a.jpg`)).status;
    expect(last).toBe(429);
  });
});
