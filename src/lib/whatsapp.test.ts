import { describe, it, expect } from "vitest";
import {
  buildWhatsappUrl,
  DEFAULT_WHATSAPP_NUMBER,
  getWhatsappNumber,
  stripHandoffMarker,
  WHATSAPP_MARKER,
} from "./whatsapp";

describe("getWhatsappNumber", () => {
  it("defaults to the owner's number", () => {
    expect(getWhatsappNumber(undefined)).toBe("917310815050");
    expect(DEFAULT_WHATSAPP_NUMBER).toBe("917310815050");
  });
  it("keeps digits only", () => {
    expect(getWhatsappNumber("+91 98765-43210")).toBe("919876543210");
    expect(getWhatsappNumber("0091 98765 43210")).toBe("919876543210");
  });
  it("adds 91 to a bare ten-digit number", () => {
    expect(getWhatsappNumber("9876543210")).toBe("919876543210");
  });
  it("falls back when the value is junk", () => {
    expect(getWhatsappNumber("call me")).toBe(DEFAULT_WHATSAPP_NUMBER);
    expect(getWhatsappNumber("12345")).toBe(DEFAULT_WHATSAPP_NUMBER);
  });
});

describe("buildWhatsappUrl", () => {
  it("builds a wa.me link with the question and a context line", () => {
    const url = new URL(buildWhatsappUrl({ question: "Is Studio X free on 12 Feb?" }));
    expect(url.origin + url.pathname).toBe("https://wa.me/917310815050");
    const text = url.searchParams.get("text")!;
    expect(text).toContain("My question: Is Studio X free on 12 Feb?");
    expect(text).toContain("SAATHI");
  });
  it("encodes awkward characters and collapses whitespace", () => {
    const url = buildWhatsappUrl({ question: "a & b?\n\n  100% #1", number: "911234567890" });
    expect(url).toContain("https://wa.me/911234567890?text=");
    expect(url).not.toContain("&b");
    expect(new URL(url).searchParams.get("text")).toContain("a & b? 100% #1");
  });
  it("cuts a very long question", () => {
    const text = new URL(buildWhatsappUrl({ question: "x".repeat(2000) })).searchParams.get("text")!;
    expect(text.length).toBeLessThan(450);
  });
  it("works without a question", () => {
    const text = new URL(buildWhatsappUrl()).searchParams.get("text")!;
    expect(text).not.toContain("My question");
  });
});

describe("stripHandoffMarker", () => {
  it("removes the marker and reports the handoff", () => {
    expect(stripHandoffMarker(`Please ask the team.\n${WHATSAPP_MARKER}`)).toEqual({
      text: "Please ask the team.",
      handoff: true,
    });
  });
  it("leaves normal text alone", () => {
    expect(stripHandoffMarker("hello")).toEqual({ text: "hello", handoff: false });
  });
});
