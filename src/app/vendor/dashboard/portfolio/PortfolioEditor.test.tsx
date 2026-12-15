import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const upload = vi.hoisted(() => vi.fn());
const actions = vi.hoisted(() => ({
  addPortfolioImage: vi.fn(),
  deletePortfolioImage: vi.fn(),
  setCoverImage: vi.fn(),
}));
vi.mock("@vercel/blob/client", () => ({ upload }));
vi.mock("@/lib/actions/portfolio", () => actions);

import { PortfolioEditor } from "./PortfolioEditor";

const props = { vendorId: "v1", initialItems: [], initialCover: null, uploadsEnabled: true };
const photo = (type = "image/jpeg", name = "a.jpg") => new File(["x"], name, { type });
const input = () => document.getElementById("portfolio-upload") as HTMLInputElement;

beforeEach(() => vi.resetAllMocks());

describe("PortfolioEditor uploads", () => {
  it("is disabled, and says why, when storage is not configured", () => {
    render(<PortfolioEditor {...props} uploadsEnabled={false} />);
    expect(input()).toBeDisabled();
    expect(screen.getByText(/uploads are not switched on/i)).toBeInTheDocument();
  });

  it("sends the file straight to storage, then records its URL", async () => {
    upload.mockResolvedValue({ url: "https://s.public.blob.vercel-storage.com/portfolio/v1/a.jpg" });
    actions.addPortfolioImage.mockResolvedValue({ ok: true, id: "p1", url: "https://s/a.jpg" });
    const file = photo();
    render(<PortfolioEditor {...props} />);
    await userEvent.setup().upload(input(), file);
    expect(upload).toHaveBeenCalledWith("portfolio/v1/a.jpg", file, {
      access: "public",
      handleUploadUrl: "/api/vendor/portfolio/upload",
      contentType: "image/jpeg",
    });
    expect(actions.addPortfolioImage).toHaveBeenCalledWith({
      url: "https://s.public.blob.vercel-storage.com/portfolio/v1/a.jpg",
    });
    expect(await screen.findByRole("img", { name: "Portfolio" })).toBeInTheDocument();
  });

  it("shows an error when the upload fails", async () => {
    upload.mockRejectedValue(new Error("Failed to retrieve the client token"));
    render(<PortfolioEditor {...props} />);
    await userEvent.setup().upload(input(), photo());
    expect(await screen.findByText(/upload failed/i)).toBeInTheDocument();
    expect(actions.addPortfolioImage).not.toHaveBeenCalled();
  });

  it("rejects unsupported types before uploading", async () => {
    render(<PortfolioEditor {...props} />);
    await userEvent.setup({ applyAccept: false }).upload(input(), photo("image/gif", "a.gif"));
    expect(await screen.findByText(/JPG, PNG or WebP/i, { selector: ".text-red-700" })).toBeInTheDocument();
    expect(upload).not.toHaveBeenCalled();
  });
});
