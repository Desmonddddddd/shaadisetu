// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const submit = vi.hoisted(() => vi.fn());
vi.mock("@/lib/leads", () => ({ submitCuratedRequest: submit }));

import { POST } from "./route";

let ip = 0;
const post = () =>
  POST(
    new Request("http://test/api/curated", {
      method: "POST",
      headers: { "x-forwarded-for": `10.0.0.${++ip}` },
      body: JSON.stringify({ name: "Priya", email: "p@gmail.com", message: "Need a venue in Jaipur." }),
    }),
  );

beforeEach(() => submit.mockReset());

describe("POST /api/curated", () => {
  it("201 delivered when stored and emailed", async () => {
    submit.mockResolvedValue({ saved: true, delivered: true });
    const res = await post();
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, delivered: true });
  });

  it("202 and delivered:false when stored but not emailed", async () => {
    submit.mockResolvedValue({ saved: true, delivered: false });
    const res = await post();
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ ok: true, delivered: false });
  });

  it("502 when neither stored nor emailed", async () => {
    submit.mockResolvedValue({ saved: false, delivered: false });
    const res = await post();
    expect(res.status).toBe(502);
    expect((await res.json()).ok).toBe(false);
  });
});
