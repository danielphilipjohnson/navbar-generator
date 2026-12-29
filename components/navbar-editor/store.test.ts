import { describe, it, expect } from "vitest";
import {
  editorReducer,
  historyReducer,
  initHistory,
  createInitialState,
  actions,
  historyActions,
  selectSelectedItem,
  selectVisibleItems,
  canUndo,
  canRedo,
  defaultAppearance,
} from "./store";
import type { NavItem, SimpleNavItem } from "./types";

const link = (id: string, label = id): SimpleNavItem => ({ id, label, href: `/${id}`, type: "link" });

function makeState(items: NavItem[] = [link("1", "Home"), link("2", "About")]): ReturnType<typeof createInitialState> {
  return createInitialState(items);
}

describe("editorReducer", () => {
  it("adds an item at the end by default", () => {
    const s = makeState();
    const next = editorReducer(s, actions.addItem(link("3", "New")));
    expect(next.items).toHaveLength(3);
    expect(next.items[2].label).toBe("New");
    expect(next.selectedId).toBe("3");
  });

  it("adds an item at a specific index", () => {
    const s = makeState();
    const next = editorReducer(s, actions.addItem(link("3"), 1));
    expect(next.items.map(i => i.id)).toEqual(["1", "3", "2"]);
  });

  it("updates an item by id", () => {
    const s = makeState();
    const next = editorReducer(s, actions.updateItem({ ...s.items[0], label: "Renamed" }));
    expect(next.items[0].label).toBe("Renamed");
  });

  it("deletes an item and clears selection if selected", () => {
    const s = { ...makeState(), selectedId: "1" };
    const next = editorReducer(s, actions.deleteItem("1"));
    expect(next.items).toHaveLength(1);
    expect(next.selectedId).toBeNull();
  });

  it("reorders items above target", () => {
    const s = makeState([link("1"), link("2"), link("3")]);
    const next = editorReducer(s, actions.reorderItems("3", "1", "above"));
    expect(next.items.map(i => i.id)).toEqual(["3", "1", "2"]);
  });

  it("reorders items below target", () => {
    const s = makeState([link("1"), link("2"), link("3")]);
    const next = editorReducer(s, actions.reorderItems("1", "3", "below"));
    expect(next.items.map(i => i.id)).toEqual(["2", "3", "1"]);
  });

  it("changes item type from link to dropdown", () => {
    const s = makeState([link("1")]);
    const next = editorReducer(s, actions.changeItemType("1", "dropdown"));
    expect(next.items[0].type).toBe("dropdown");
    expect("children" in next.items[0]).toBe(true);
  });

  it("sets an appearance field", () => {
    const s = makeState();
    const next = editorReducer(s, actions.setAppearanceField("brandColor", "#ff0000"));
    expect(next.appearance.brandColor).toBe("#ff0000");
  });

  it("sets full appearance", () => {
    const s = makeState();
    const next = editorReducer(s, actions.setAppearance({ ...defaultAppearance, logo: "test." }));
    expect(next.appearance.logo).toBe("test.");
  });

  it("loads a template and clears selection", () => {
    const s = { ...makeState(), selectedId: "1" };
    const newItems = [link("a"), link("b"), link("c")];
    const next = editorReducer(s, actions.loadTemplate("simple", newItems));
    expect(next.selectedTemplate).toBe("simple");
    expect(next.items).toHaveLength(3);
    expect(next.selectedId).toBeNull();
  });
});

describe("selectors", () => {
  it("selectSelectedItem returns the right item", () => {
    const s = { ...makeState(), selectedId: "2" };
    expect(selectSelectedItem(s)?.id).toBe("2");
  });

  it("selectSelectedItem returns null when nothing selected", () => {
    expect(selectSelectedItem(makeState())).toBeNull();
  });

  it("selectVisibleItems filters by device", () => {
    const items: NavItem[] = [
      { id: "1", label: "A", href: "/a", type: "link", visibleOnMobile: false },
      { id: "2", label: "B", href: "/b", type: "link" },
    ];
    const desktop = { ...makeState(items), device: "desktop" as const };
    const mobile = { ...makeState(items), device: "mobile" as const };
    expect(selectVisibleItems(desktop)).toHaveLength(2);
    expect(selectVisibleItems(mobile)).toHaveLength(1);
  });
});

describe("historyReducer", () => {
  it("tracks undoable actions", () => {
    let h = initHistory(makeState());
    h = historyReducer(h, actions.addItem(link("3")));
    expect(canUndo(h)).toBe(true);
    expect(h.present.items).toHaveLength(3);
  });

  it("does not track UI-only actions", () => {
    let h = initHistory(makeState());
    h = historyReducer(h, actions.setView("structure"));
    expect(canUndo(h)).toBe(false);
    expect(h.present.view).toBe("structure");
  });

  it("undo restores previous state", () => {
    let h = initHistory(makeState());
    h = historyReducer(h, actions.addItem(link("3")));
    h = historyReducer(h, historyActions.undo());
    expect(h.present.items).toHaveLength(2);
    expect(canRedo(h)).toBe(true);
  });

  it("redo reapplies undone action", () => {
    let h = initHistory(makeState());
    h = historyReducer(h, actions.addItem(link("3")));
    h = historyReducer(h, historyActions.undo());
    h = historyReducer(h, historyActions.redo());
    expect(h.present.items).toHaveLength(3);
  });

  it("new action clears future", () => {
    let h = initHistory(makeState());
    h = historyReducer(h, actions.addItem(link("3")));
    h = historyReducer(h, historyActions.undo());
    h = historyReducer(h, actions.addItem(link("4")));
    expect(canRedo(h)).toBe(false);
  });

  it("undo on empty history is a no-op", () => {
    const h = initHistory(makeState());
    const next = historyReducer(h, historyActions.undo());
    expect(next).toBe(h);
  });
});
