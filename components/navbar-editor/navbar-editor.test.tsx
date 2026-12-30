import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import NavbarEditor from "../navbar-editor";
import { EXPECTED_FULL_TAILWIND_V4_TOKENS, FULL_TAILWIND_V4_THEME } from "@/lib/__fixtures__/tailwind-v4-theme";

const defaultMatchMedia = window.matchMedia;

const useMobileViewport = () => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: query === "(max-width: 860px)" || query === "(hover: none)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
};

describe("NavbarEditor interaction", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(window, "matchMedia", { writable: true, value: defaultMatchMedia });
    document.body.style.overflow = "";
  });

  it("renders the top bar with brand and export button", () => {
    render(<NavbarEditor />);
    expect(screen.getAllByText(/nav/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Export Code")).toBeInTheDocument();
  });

  it("renders undo and redo buttons (disabled initially)", () => {
    render(<NavbarEditor />);
    const undoBtn = screen.getByLabelText("Undo");
    const redoBtn = screen.getByLabelText("Redo");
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
    const undoBtn = screen.getByLabelText("Undo");
    expect(undoBtn).toBeDisabled();
    const input = screen.getByPlaceholderText("Add nav item...");
    fireEvent.change(input, { target: { value: "Test" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(undoBtn).not.toBeDisabled();
  });

  it("switches sidebar tabs", () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("Templates"));
    expect(screen.getByText("Navigation templates")).toBeInTheDocument();
  });

  it("exposes every panel and fits the tabs in the mobile drawer", () => {
    useMobileViewport();
    render(<NavbarEditor />);
    fireEvent.click(screen.getByLabelText("Open menu"));
    const menu = screen.getByRole("group", { name: "Editor panels" });
    for (const label of ["Items", "Settings", "Templates", "Projects"]) {
      expect(within(menu).getByText(label)).toBeInTheDocument();
    }
    fireEvent.click(within(menu).getByText("Templates"));
    const dialog = screen.getByRole("dialog", { name: "Templates panel" });
    expect(within(dialog).getByText("Navigation templates")).toBeInTheDocument();
    const tabs = within(dialog).getByRole("navigation", { name: "Panel sections" });
    for (const label of ["Items", "Settings", "Templates", "Projects"]) {
      expect(within(tabs).getByText(label).closest("button")).toHaveStyle({ minWidth: "0", flexDirection: "column" });
    }
    expect(document.body.style.overflow).toBe("hidden");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("closes the mobile drawer with its close button and backdrop", () => {
    useMobileViewport();
    render(<NavbarEditor />);
    const openPanel = (label: string) => {
      fireEvent.click(screen.getByLabelText("Open menu"));
      fireEvent.click(within(screen.getByRole("group", { name: "Editor panels" })).getByText(label));
    };
    openPanel("Settings");
    const dialog = screen.getByRole("dialog", { name: "Settings panel" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText("Theme Presets").closest("button")).toHaveStyle({ minHeight: "44px" });
    fireEvent.focus(within(dialog).getByText("Reset all"));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Close panel"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    openPanel("Items");
    fireEvent.click(screen.getByLabelText("Close panel backdrop"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
  });

  it("opens the command palette with Ctrl+K and closes with Escape", () => {
    render(<NavbarEditor />);
    expect(screen.queryByLabelText("Command palette input")).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByLabelText("Command palette input")).toBeInTheDocument();
    expect(screen.getByText("Add nav item")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByLabelText("Command palette input")).not.toBeInTheDocument();
  });

  it("filters nav items via search", () => {
    render(<NavbarEditor />);
    const search = screen.getByLabelText("Search navigation items");
    fireEvent.change(search, { target: { value: "pricing" } });
    expect(document.getElementById("nav-row-5")).not.toBeNull();
    expect(document.getElementById("nav-row-6")).toBeNull();
    expect(document.getElementById("nav-row-1")).toBeNull();
  });

  it("selects an item from the edit panel and shows the inspector with breadcrumbs", () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getAllByText("Home")[0]);
    expect(screen.getByText("Inspector")).toBeInTheDocument();
    expect(screen.getByLabelText("Selection path")).toBeInTheDocument();
  });

  it("deletes the selected item with the Delete key", () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getAllByText("Home")[0]);
    fireEvent.keyDown(window, { key: "Delete" });
    expect(screen.queryByText("Home")).not.toBeInTheDocument();
  });

  it("duplicates the selected item with Ctrl+D", () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getAllByText("Pricing")[0]);
    fireEvent.keyDown(window, { key: "d", ctrlKey: true });
    expect(screen.getAllByText("Pricing").length).toBeGreaterThan(1);
  });

  it("shows a context menu on right-click with item actions", () => {
    render(<NavbarEditor />);
    fireEvent.contextMenu(screen.getAllByText("Home")[0]);
    const menu = screen.getByRole("menu", { name: "Context menu" });
    expect(within(menu).getByText("Duplicate item")).toBeInTheDocument();
    expect(within(menu).getByText("Copy item")).toBeInTheDocument();
    expect(within(menu).getByText("Paste")).toBeInTheDocument();
    expect(within(menu).getByText("Delete item")).toBeInTheDocument();
  });

  it("switches to structure view and selects a nested column from the tree", () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("Structure Map"));
    fireEvent.click(screen.getByText("By Product"));
    expect(screen.getByText("Inspector")).toBeInTheDocument();
    const crumbs = screen.getByLabelText("Selection path");
    expect(crumbs.textContent).toContain("Products");
    expect(crumbs.textContent).toContain("By Product");
  });

  it("shows an empty inspector state when nothing is selected", () => {
    render(<NavbarEditor />);
    expect(screen.getByText("Nothing selected")).toBeInTheDocument();
  });

  it("multi-selects items with Ctrl+click and shows the bulk bar", () => {
    render(<NavbarEditor />);
    fireEvent.click(document.getElementById("nav-row-1")!);
    fireEvent.click(document.getElementById("nav-row-5")!, { ctrlKey: true });
    expect(screen.getByText("2 items selected")).toBeInTheDocument();
  });

  it("bulk deletes selected items", () => {
    render(<NavbarEditor />);
    fireEvent.click(document.getElementById("nav-row-1")!);
    fireEvent.click(document.getElementById("nav-row-5")!, { ctrlKey: true });
    fireEvent.click(screen.getByLabelText("Delete"));
    expect(document.getElementById("nav-row-1")).toBeNull();
    expect(document.getElementById("nav-row-5")).toBeNull();
    expect(document.getElementById("nav-row-2")).not.toBeNull();
  });

  it("selects all items with Ctrl+A and clears with Escape", () => {
    render(<NavbarEditor />);
    fireEvent.keyDown(window, { key: "a", ctrlKey: true });
    expect(screen.getByText("6 items selected")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByText("6 items selected")).not.toBeInTheDocument();
    expect(screen.getByText("Nothing selected")).toBeInTheDocument();
  });

  it("shows a toast when copying a selection", () => {
    render(<NavbarEditor />);
    fireEvent.click(document.getElementById("nav-row-1")!);
    fireEvent.keyDown(window, { key: "c", ctrlKey: true });
    expect(screen.getByText(/Copied/)).toBeInTheDocument();
  });

  it("shows a consistent tooltip on hover over chrome buttons", () => {
    render(<NavbarEditor />);
    const undoBtn = screen.getByLabelText("Undo");
    fireEvent.mouseOver(undoBtn);
    expect(screen.getByRole("tooltip")).toHaveTextContent("Undo (Ctrl+Z)");
    fireEvent.mouseLeave(undoBtn);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("renders promo content as a Featured content column with no right-side card section", () => {
    render(<NavbarEditor />);
    fireEvent.click(document.getElementById("nav-row-2")!);
    expect(screen.queryByText("Featured card (right side)")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Structure Map"));
    expect(screen.getByText("Adaptive content")).toBeInTheDocument();
  });

  it("selecting a theme preset changes the navbar colours", () => {
    render(<NavbarEditor />);
    const nav = screen.getByLabelText("Main navigation");
    const before = nav.style.background;
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByText("Theme Presets"));
    fireEvent.click(screen.getByText("E-commerce"));
    expect(nav.style.background).not.toBe(before);
    expect(nav.style.background).toBe("rgb(255, 247, 237)");
  });

  it("adds saved themes to the preset grid as square custom tiles", () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByText("Theme Presets"));
    const grid = screen.getByRole("group", { name: "Theme presets" });
    fireEvent.change(screen.getByPlaceholderText("Theme name (e.g. Acme Corp)"), { target: { value: "Acme Corp" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const tile = within(grid).getByRole("button", { name: "Load custom theme Acme Corp" });
    expect(within(tile).getByText("Custom")).toBeInTheDocument();
    expect(within(tile).getByText(/Acme Corp/)).toBeInTheDocument();
    expect(tile).toHaveStyle({ aspectRatio: "1" });
    expect(screen.queryByRole("button", { name: "Load" })).not.toBeInTheDocument();
    fireEvent.click(tile);
    expect(screen.getByText(/Theme “Acme Corp” loaded/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete theme Acme Corp" }));
    expect(within(grid).queryByRole("button", { name: "Load custom theme Acme Corp" })).not.toBeInTheDocument();
  });

  it("imports pasted theme tokens and edits the imported colour palette", async () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByText("Theme Presets"));
    fireEvent.change(screen.getByPlaceholderText(/@theme/), { target: { value: "@theme { --color-primary: #355e3b; --color-accent: #c28e5c; }" } });
    fireEvent.click(screen.getByText("Import tokens"));
    expect(await screen.findByLabelText("Edit colour primary")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Edit colour primary"), { target: { value: "#123456" } });
    expect(screen.getByText("#123456")).toBeInTheDocument();
  });

  it("imports a theme from an uploaded file", async () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByText("Theme Presets"));
    const file = new File(["@theme { --color-brand: #123456; }"], "theme.css", { type: "text/css" });
    const input = document.querySelector('input[accept^=".css"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByLabelText("Edit colour brand")).toBeInTheDocument();
    expect(screen.getByText("#123456")).toBeInTheDocument();
  });

  it("imports every expected value from the full theme file and pasted CSS", async () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByText("Theme Presets"));
    const expectColours = async () => {
      for (const [name, value] of Object.entries(EXPECTED_FULL_TAILWIND_V4_TOKENS.colors)) {
        expect(await screen.findByLabelText(`Edit colour ${name}`)).toHaveValue(value);
      }
      expect(screen.getByText("13 colour tokens loaded")).toBeInTheDocument();
    };
    const file = new File([FULL_TAILWIND_V4_THEME], "theme.css", { type: "text/css" });
    const input = document.querySelector('input[accept^=".css"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    expect(await screen.findByText("Imported 13 colour tokens from theme.css", { exact: true })).toBeInTheDocument();
    await expectColours();
    const textarea = screen.getByPlaceholderText(/@theme/);
    expect(textarea).toHaveValue(FULL_TAILWIND_V4_THEME);
    fireEvent.change(textarea, { target: { value: "" } });
    fireEvent.change(textarea, { target: { value: FULL_TAILWIND_V4_THEME } });
    fireEvent.click(screen.getByText("Import tokens"));
    expect(await screen.findByText("Imported 13 colour tokens", { exact: true })).toBeInTheDocument();
    await expectColours();
    fireEvent.click(screen.getByLabelText("Back"));
    fireEvent.click(screen.getByText("Typography"));
    for (const [name, value] of Object.entries(EXPECTED_FULL_TAILWIND_V4_TOKENS.fontSize)) {
      expect(screen.getByLabelText(`Size ${name}`)).toHaveValue(value);
    }
  });

  it("shows a type scale in typography populated from the tailwind v4 import", async () => {
    render(<NavbarEditor />);
    fireEvent.click(screen.getByText("Settings"));
    fireEvent.click(screen.getByText("Theme Presets"));
    fireEvent.change(screen.getByPlaceholderText(/@theme/), { target: { value: "@theme { --text-xs: 0.75rem; --text-base: 1rem; --color-primary: #355e3b; }" } });
    fireEvent.click(screen.getByText("Import tokens"));
    await screen.findByLabelText("Edit colour primary");
    fireEvent.click(screen.getByLabelText("Back"));
    fireEvent.click(screen.getByText("Typography"));
    expect(screen.getByText("Type scale")).toBeInTheDocument();
    expect(screen.getByText("text-xs")).toBeInTheDocument();
    expect(screen.getByText("text-base")).toBeInTheDocument();
    expect(screen.getByLabelText("Size xs")).toHaveValue("0.75rem");
    fireEvent.change(screen.getByLabelText("Size xs"), { target: { value: "0.8rem" } });
    expect(screen.getByLabelText("Size xs")).toHaveValue("0.8rem");
  });

  it("shows grid layout controls in the mega menu editor and edits them", () => {
    render(<NavbarEditor />);
    fireEvent.click(document.getElementById("nav-row-2")!);
    expect(screen.getByText("Grid layout")).toBeInTheDocument();
    const colsInput = screen.getByLabelText("Grid columns");
    expect(colsInput).toHaveValue(3);
    fireEvent.change(colsInput, { target: { value: "5" } });
    expect(screen.getByLabelText("Grid columns")).toHaveValue(5);
    expect(screen.getByLabelText("Reset Grid columns to default")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Reset Grid columns to default"));
    expect(screen.getByLabelText("Grid columns")).toHaveValue(3);
  });
});
