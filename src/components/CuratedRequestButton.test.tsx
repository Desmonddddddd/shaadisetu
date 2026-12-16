import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CuratedRequestButton from "./CuratedRequestButton";
import FinanceLeadButton from "./FinanceLeadButton";

async function submit(delivered: boolean, openLabel: string, sendLabel: string, detailsLabel: RegExp) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, delivered }), { status: delivered ? 201 : 202 }),
    ),
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: openLabel }));
  await user.type(screen.getByLabelText(/your name/i), "Priya");
  await user.type(screen.getByLabelText(/email/i), "p@gmail.com");
  await user.type(screen.getByLabelText(detailsLabel), "Need a venue in Jaipur.");
  await user.click(screen.getByRole("button", { name: sendLabel }));
}

describe.each([
  ["curated", <CuratedRequestButton key="c" />, "Send us a request", "Send Request", /looking for/i],
  ["finance", <FinanceLeadButton key="f" topic="Loans" cta="Talk" />, "Talk", "Send Enquiry", /few details/i],
])("%s request form", (_n, ui, openLabel, sendLabel, detailsLabel) => {
  it("does not claim the request was sent when it was only saved", async () => {
    render(ui);
    await submit(false, openLabel, sendLabel, detailsLabel);
    expect(await screen.findByText(/saved, but not yet sent/i)).toBeInTheDocument();
    expect(screen.queryByText(/request submitted/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/within 48 hours/i)).not.toBeInTheDocument();
  });

  it("confirms when it was delivered", async () => {
    render(ui);
    await submit(true, openLabel, sendLabel, detailsLabel);
    expect(await screen.findByText(/request submitted/i)).toBeInTheDocument();
  });
});
