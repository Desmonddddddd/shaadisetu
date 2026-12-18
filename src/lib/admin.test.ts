// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const auth = vi.hoisted(() => vi.fn());
const db = vi.hoisted(() => ({ userAccount: { findUnique: vi.fn() } }));
const notFound = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
);
vi.mock("@/lib/auth/auth", () => ({ auth }));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("next/navigation", () => ({ notFound }));

import { adminEmails, getAdmin, requireAdmin } from "./admin";

beforeEach(() => {
  vi.resetAllMocks();
  notFound.mockImplementation(() => {
    throw new Error("NEXT_NOT_FOUND");
  });
});
afterEach(() => vi.unstubAllEnvs());

const signedInUser = (email = "Owner@Example.com") => {
  auth.mockResolvedValue({ user: { id: "u1", kind: "user" } });
  db.userAccount.findUnique.mockResolvedValue({ id: "u1", email });
};

describe("adminEmails", () => {
  it("is empty when unset or blank", () => {
    expect(adminEmails(undefined)).toEqual([]);
    expect(adminEmails(" , ")).toEqual([]);
  });
  it("splits, trims and lowercases", () => {
    expect(adminEmails(" A@x.com, b@Y.com ")).toEqual(["a@x.com", "b@y.com"]);
  });
});

describe("admin gate", () => {
  it("denies everyone when ADMIN_EMAILS is unset, without touching the session", async () => {
    vi.stubEnv("ADMIN_EMAILS", "");
    signedInUser();
    expect(await getAdmin()).toBeNull();
    expect(auth).not.toHaveBeenCalled();
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("denies a signed-out visitor", async () => {
    vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
    auth.mockResolvedValue(null);
    expect(await getAdmin()).toBeNull();
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("denies a signed-in user who is not on the list", async () => {
    vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
    signedInUser("someone@else.com");
    expect(await getAdmin()).toBeNull();
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("denies a vendor session even if the vendor email is on the list", async () => {
    vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
    auth.mockResolvedValue({ user: { id: "a1", kind: "vendor", email: "owner@example.com" } });
    expect(await getAdmin()).toBeNull();
    expect(db.userAccount.findUnique).not.toHaveBeenCalled();
  });

  it("denies when the account no longer exists", async () => {
    vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
    auth.mockResolvedValue({ user: { id: "u1", kind: "user" } });
    db.userAccount.findUnique.mockResolvedValue(null);
    expect(await getAdmin()).toBeNull();
  });

  it("admits a listed user, case-insensitively, using the stored email", async () => {
    vi.stubEnv("ADMIN_EMAILS", "OWNER@example.com, other@x.com");
    signedInUser("Owner@Example.com");
    expect(await getAdmin()).toEqual({ email: "owner@example.com" });
    await expect(requireAdmin()).resolves.toEqual({ email: "owner@example.com" });
  });
});
