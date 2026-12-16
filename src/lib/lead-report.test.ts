// @vitest-environment node
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/email", () => ({ EmailNotConfiguredError: class extends Error {} }));

import { buildLeadReport, formatLeadReport } from "./lead-report";

function fakeDb() {
  return {
    enquiry: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: "e1",
          createdAt: new Date("2026-12-15T10:00:00Z"),
          name: "Priya",
          phone: "9876543210",
          eventDate: "2027-02-01",
          notifyStatus: "failed",
          notifyError: "domain not verified",
          vendor: { id: "v1", name: "Studio", email: "s@realvendor.in" },
        },
      ]),
    },
    curatedRequest: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: "c1",
          createdAt: new Date("2026-12-15T11:00:00Z"),
          name: "Asha",
          email: "asha@gmail.com",
          phone: null,
          message: "Need a venue.",
          notifyStatus: "not_configured",
          notifyError: null,
        },
      ]),
    },
    vendor: {
      findMany: vi.fn().mockResolvedValue([
        { id: "v1", name: "Studio", email: "s@realvendor.in" },
        { id: "v2", name: "Demo", email: "v2@vendors.shaadisetu.test" },
        { id: "v3", name: "Silent", email: null },
      ]),
    },
  };
}

describe("lead report", () => {
  it("lists unsent leads and vendors that can never be emailed", async () => {
    const db = fakeDb();
    const report = await buildLeadReport(db);
    expect(db.enquiry.findMany.mock.calls[0][0].where).toEqual({ notifyStatus: { not: "sent" } });
    expect(db.curatedRequest.findMany.mock.calls[0][0].where).toEqual({ notifyStatus: { not: "sent" } });
    expect(report.vendorsWithoutEmail.map((v) => [v.id, v.problem])).toEqual([
      ["v2", "undeliverable"],
      ["v3", "missing"],
    ]);

    const text = formatLeadReport(report);
    for (const part of ["e1", "9876543210", "domain not verified", "c1", "asha@gmail.com", "v2", "v3"]) {
      expect(text).toContain(part);
    }
  });

  it("strips control characters from visitor text before printing", async () => {
    const db = fakeDb();
    db.curatedRequest.findMany.mockResolvedValue([
      { id: "c2", createdAt: new Date(), name: "x\u001b[2J", email: "a@b.in", phone: null,
        message: "line1\nline2", notifyStatus: "failed", notifyError: null },
    ]);
    const text = formatLeadReport(await buildLeadReport(db));
    expect(text).not.toContain("\u001b");
    expect(text).toContain("line1 line2");
  });
});
