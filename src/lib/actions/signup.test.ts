// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const db = vi.hoisted(() => ({
  vendorAccount: { findUnique: vi.fn(), create: vi.fn() },
  vendor: { findUnique: vi.fn() },
}));
const signIn = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/auth/auth", () => ({ signIn }));

import { signupVendor } from "./signup";

const input = (email: string) => ({
  email,
  password: "password1",
  confirmPassword: "password1",
});

beforeEach(() => {
  vi.resetAllMocks();
  db.vendorAccount.findUnique.mockResolvedValue(null);
});

describe("signupVendor", () => {
  it("creates a pending, unlinked account even when the email matches a vendor", async () => {
    db.vendor.findUnique.mockResolvedValue({ id: "v1", email: "v1@vendors.shaadisetu.test" });

    const result = await signupVendor(input("v1@vendors.shaadisetu.test"));

    expect(result).toEqual({ ok: true, status: "pending" });
    const { data } = db.vendorAccount.create.mock.calls[0][0];
    expect(data.status).toBe("pending");
    expect(data.vendorId ?? null).toBeNull();
    expect(signIn).not.toHaveBeenCalled();
  });

  it("stores a hash, never the password", async () => {
    await signupVendor(input("new@example.com"));
    const { data } = db.vendorAccount.create.mock.calls[0][0];
    expect(data.passwordHash).not.toContain("password1");
    expect(data.passwordHash).toMatch(/^\$2[aby]\$/);
  });
});
