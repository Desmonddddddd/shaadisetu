// @vitest-environment node
import { describe, it, expect } from "vitest";
import { databaseHost, isLocalDatabaseUrl, assertLocalDatabase } from "./dbGuard";

describe("isLocalDatabaseUrl", () => {
  it.each([
    "postgresql://u:p@localhost:5432/shaadisetu?schema=public",
    "postgres://u:p@127.0.0.1/db",
    "postgresql://u:p@[::1]:5432/db",
    "postgresql://u:p@localhost/db?host=/var/run/postgresql",
  ])("accepts %s", (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(true);
  });

  it.each([
    undefined,
    "",
    "not a url",
    "postgresql://u:p@ep-cool-name.ap-southeast-1.aws.neon.tech/db",
    "postgresql://u:p@localhost.example.com/db",
    "postgresql://localhost:p@db.example.com/db",
    "postgresql://u:p@localhost/db?host=db.example.com",
    "prisma://accelerate.prisma-data.net/?api_key=k",
    "mysql://u:p@localhost/db",
  ])("refuses %s", (url) => {
    expect(isLocalDatabaseUrl(url)).toBe(false);
  });
});

describe("databaseHost", () => {
  it("returns the effective host", () => {
    expect(databaseHost("postgresql://u:p@DB.Example.com:5432/x")).toBe("db.example.com");
    expect(databaseHost("postgresql://u:p@localhost/x?host=db.example.com")).toBe("db.example.com");
    expect(databaseHost("nonsense")).toBeNull();
  });
});

describe("assertLocalDatabase", () => {
  it("throws for a remote database without printing credentials", () => {
    const url = "postgresql://admin:s3cret@db.example.com/prod";
    expect(() => assertLocalDatabase(url, "seed")).toThrow(/db\.example\.com/);
    try {
      assertLocalDatabase(url, "seed");
    } catch (e) {
      expect((e as Error).message).not.toContain("s3cret");
      expect((e as Error).message).not.toContain("admin");
    }
  });

  it("passes for a local database", () => {
    expect(() => assertLocalDatabase("postgresql://u:p@localhost/x", "seed")).not.toThrow();
  });
});
