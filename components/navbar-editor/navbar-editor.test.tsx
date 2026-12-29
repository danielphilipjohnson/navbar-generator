import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import NavbarEditor from "../navbar-editor";

describe("NavbarEditor interaction", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders the top bar with brand and export button", () => {
    render(<NavbarEditor />);
    expect(screen.getAllByText(/nav/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Export Code ↗")).toBeInTheDocument();
  });

  it("renders undo and redo buttons (disabled initially)", () => {
    render(<NavbarEditor />);
    const undoBtn = screen.getByTitle("Undo (Ctrl+Z)");
    const redoBtn = screen.getByTitle("Redo (Ctrl+Shift+Z)");
    expect(undoBtn).toBeDisabled();
    expect(redoBtn).toBeDisabled();
  });

  it("shows nav items in the edit panel", () => {
    render(<NavbarEditor />);
    expect(screen.getAllByText("Home").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Book Demo").length).toBeGreaterThan(0);
  });

  it("adds a nav item via the input", () => {
    render(<NavbarEditor />);
    const input = screen.getByPlaceholderText("Add nav item...");
    fireEvent.change(input, { target: { value: "Blog" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getAllByText("Blog").length).toBeGreaterThan(0);
  });

  it("undo button becomes enabled after adding an item", () => {
    render(<NavbarEditor />);
    const undoBtn = screen.getByTitle("Undo (Ctrl+Z)");
    expect(undoBtn).toBeDisabled();
    const input = screen.getByPlaceholderText("Add nav item...");
    fireEvent.change(input, { target: { value: "Test" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(undoBtn).not.toBeDisabled();
  });

  it("switches sidebar tabs", () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("▦ Templates"));
    expect(screen.getByText("Navigation templates")).toBeInTheDocument();
  });
});
