import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { SearchSelect } from "./SearchSelect";

const options = [
  { value: "delhi", label: "New Delhi" },
  { value: "mumbai", label: "Mumbai" },
  { value: "pune", label: "Pune" },
];

function setup(value = "", onChange = vi.fn()) {
  render(<SearchSelect label="City" placeholder="All cities" options={options} value={value} onChange={onChange} allLabel="All Cities" />);
  return onChange;
}

describe("SearchSelect", () => {
  it("opens, filters as you type, and selects with Enter", () => {
    const onChange = setup();
    fireEvent.click(screen.getByText("All cities"));
    const input = screen.getByPlaceholderText(/search city/i);
    fireEvent.change(input, { target: { value: "mum" } });
    expect(screen.queryByText("Pune")).not.toBeInTheDocument();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("mumbai");
  });

  it("selects by click and can go back to All", () => {
    const onChange = setup("pune");
    expect(screen.getByText("Pune")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Pune"));
    fireEvent.click(screen.getByText("All Cities"));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("closes on Escape and on an outside click", () => {
    setup();
    fireEvent.click(screen.getByText("All cities"));
    fireEvent.keyDown(screen.getByPlaceholderText(/search city/i), { key: "Escape" });
    expect(screen.queryByPlaceholderText(/search city/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("All cities"));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByPlaceholderText(/search city/i)).not.toBeInTheDocument();
  });

  it("shows an empty message when nothing matches", () => {
    setup();
    fireEvent.click(screen.getByText("All cities"));
    fireEvent.change(screen.getByPlaceholderText(/search city/i), { target: { value: "zzz" } });
    expect(screen.getByText(/no matches/i)).toBeInTheDocument();
  });
});
