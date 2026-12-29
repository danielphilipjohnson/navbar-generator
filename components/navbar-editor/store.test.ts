import { describe, it, expect } from "vitest";
import {
  editorReducer,
  historyReducer,
  initHistory,
  createInitialState,
  actions,
  historyActions,
  selectSelectedItem,
  selectSelectedItems,
  selectVisibleItems,
  selectBreadcrumbs,
  subSelectionEquals,
  canUndo,
  canRedo,
  defaultAppearance,
} from "./store";
import type { NavItem, SimpleNavItem, MegaNavItem } from "./types";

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

describe("sub-selection", () => {
  const megaItem = (): MegaNavItem => ({
    id: "m1",
    label: "Products",
    href: "/products",
    type: "mega",
    columns: [
      { heading: "By Product", links: [{ label: "Product A", href: "/a" }, { label: "Product B", href: "/b" }] },
      { heading: "Resources", links: [{ label: "Docs", href: "/docs" }] },
    ],
  });

  it("selects an item with a sub-selection", () => {
    const s = makeState([megaItem()]);
    const next = editorReducer(s, actions.selectItem("m1", { kind: "column", columnIndex: 1 }));
    expect(next.selectedId).toBe("m1");
    expect(next.selectedSub).toEqual({ kind: "column", columnIndex: 1 });
  });

  it("clears the sub-selection when selecting null", () => {
    const s = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "column", columnIndex: 0 } as const };
    const next = editorReducer(s, actions.selectItem(null));
    expect(next.selectedId).toBeNull();
    expect(next.selectedSub).toBeNull();
  });

  it("clears the sub-selection when the selected item is deleted", () => {
    const s = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "column", columnIndex: 0 } as const };
    const next = editorReducer(s, actions.deleteItem("m1"));
    expect(next.selectedId).toBeNull();
    expect(next.selectedSub).toBeNull();
  });

  it("clears the sub-selection when a new item is added", () => {
    const s = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "column", columnIndex: 0 } as const };
    const next = editorReducer(s, actions.addItem(link("2", "New")));
    expect(next.selectedId).toBe("2");
    expect(next.selectedSub).toBeNull();
  });

  it("normalizes missing selectedSub on hydrate", () => {
    const s = makeState();
    const legacy = { ...s, selectedSub: undefined } as unknown as ReturnType<typeof createInitialState>;
    const next = editorReducer(s, actions.hydrate(legacy));
    expect(next.selectedSub).toBeNull();
  });

  it("does not track selection in undo history", () => {
    let h = initHistory(makeState([megaItem()]));
    h = historyReducer(h, actions.selectItem("m1", { kind: "column", columnIndex: 0 }));
    expect(canUndo(h)).toBe(false);
    expect(h.present.selectedSub).toEqual({ kind: "column", columnIndex: 0 });
  });
});

describe("selectBreadcrumbs", () => {
  const megaItem = (): MegaNavItem => ({
    id: "m1",
    label: "Products",
    href: "/products",
    type: "mega",
    columns: [
      { heading: "By Product", links: [{ label: "Product A", href: "/a" }] },
      { heading: "Resources", links: [{ label: "Docs", href: "/docs" }] },
    ],
    grid: { items: [{ title: "Apps" }] },
    featured: { title: "Highlight" },
  });

  it("returns empty when nothing is selected", () => {
    expect(selectBreadcrumbs(makeState([megaItem()]))).toEqual([]);
  });

  it("returns just the item for a top-level selection", () => {
    const s = { ...makeState([megaItem()]), selectedId: "m1" };
    const crumbs = selectBreadcrumbs(s);
    expect(crumbs.map(c => c.label)).toEqual(["Products"]);
    expect(crumbs[0].sub).toBeNull();
  });

  it("builds item > column crumbs", () => {
    const s = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "column", columnIndex: 1 } as const };
    const crumbs = selectBreadcrumbs(s);
    expect(crumbs.map(c => c.label)).toEqual(["Products", "Resources"]);
    expect(crumbs[1].sub).toEqual({ kind: "column", columnIndex: 1 });
  });

  it("builds item > column > link crumbs", () => {
    const s = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "link", columnIndex: 0, linkIndex: 0 } as const };
    const crumbs = selectBreadcrumbs(s);
    expect(crumbs.map(c => c.label)).toEqual(["Products", "By Product", "Product A"]);
    expect(crumbs[1].sub).toEqual({ kind: "column", columnIndex: 0 });
    expect(crumbs[2].sub).toEqual({ kind: "link", columnIndex: 0, linkIndex: 0 });
  });

  it("builds crumbs for grid items and featured cards", () => {
    const grid = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "grid-item", gridIndex: 0 } as const };
    expect(selectBreadcrumbs(grid).map(c => c.label)).toEqual(["Products", "Apps"]);
    const featured = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "featured" } as const };
    expect(selectBreadcrumbs(featured).map(c => c.label)).toEqual(["Products", "Highlight"]);
  });

  it("builds crumbs for dropdown children", () => {
    const dd: NavItem = { id: "d1", label: "Resources", href: "/r", type: "dropdown", children: [{ id: "c1", label: "Blog", href: "/blog" }] };
    const s = { ...makeState([dd]), selectedId: "d1", selectedSub: { kind: "child", childId: "c1" } as const };
    expect(selectBreadcrumbs(s).map(c => c.label)).toEqual(["Resources", "Blog"]);
  });

  it("returns empty for stale sub-selections", () => {
    const s = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "column", columnIndex: 99 } as const };
    expect(selectBreadcrumbs(s)).toEqual([]);
    const staleLink = { ...makeState([megaItem()]), selectedId: "m1", selectedSub: { kind: "link", columnIndex: 0, linkIndex: 99 } as const };
    expect(selectBreadcrumbs(staleLink)).toEqual([]);
  });
});

describe("subSelectionEquals", () => {
  it("compares sub-selections by value", () => {
    expect(subSelectionEquals(null, null)).toBe(true);
    expect(subSelectionEquals(null, { kind: "featured" })).toBe(false);
    expect(subSelectionEquals({ kind: "column", columnIndex: 0 }, { kind: "column", columnIndex: 0 })).toBe(true);
    expect(subSelectionEquals({ kind: "column", columnIndex: 0 }, { kind: "column", columnIndex: 1 })).toBe(false);
    expect(subSelectionEquals({ kind: "link", columnIndex: 0, linkIndex: 1 }, { kind: "link", columnIndex: 0, linkIndex: 1 })).toBe(true);
    expect(subSelectionEquals({ kind: "link", columnIndex: 0, linkIndex: 1 }, { kind: "column", columnIndex: 0 })).toBe(false);
    expect(subSelectionEquals({ kind: "child", childId: "a" }, { kind: "child", childId: "b" })).toBe(false);
    expect(subSelectionEquals({ kind: "featured" }, { kind: "featured" })).toBe(true);
  });
});

describe("multi-selection", () => {
  it("tracks selectedIds on plain selection", () => {
    const s = makeState();
    const next = editorReducer(s, actions.selectItem("1"));
    expect(next.selectedId).toBe("1");
    expect(next.selectedIds).toEqual(["1"]);
  });

  it("adds to the selection with additive select", () => {
    let s = makeState([link("1", "A"), link("2", "B"), link("3", "C")]);
    s = editorReducer(s, actions.selectItem("1"));
    s = editorReducer(s, actions.selectItem("2", null, { additive: true }));
    expect(s.selectedIds).toEqual(["1", "2"]);
    expect(s.selectedId).toBe("2");
  });

  it("removes from the selection when additive-selecting a selected item", () => {
    let s = makeState([link("1", "A"), link("2", "B")]);
    s = editorReducer(s, actions.selectItem("1"));
    s = editorReducer(s, actions.selectItem("2", null, { additive: true }));
    s = editorReducer(s, actions.selectItem("1", null, { additive: true }));
    expect(s.selectedIds).toEqual(["2"]);
    expect(s.selectedId).toBe("2");
  });

  it("falls back to the last remaining item when the primary is removed", () => {
    let s = makeState([link("1", "A"), link("2", "B")]);
    s = editorReducer(s, actions.selectItem("1"));
    s = editorReducer(s, actions.selectItem("2", null, { additive: true }));
    s = editorReducer(s, actions.selectItem("2", null, { additive: true }));
    expect(s.selectedIds).toEqual(["1"]);
    expect(s.selectedId).toBe("1");
  });

  it("clears the whole selection when selecting null", () => {
    let s = makeState([link("1", "A"), link("2", "B")]);
    s = editorReducer(s, actions.selectItem("1"));
    s = editorReducer(s, actions.selectItem("2", null, { additive: true }));
    s = editorReducer(s, actions.selectItem(null));
    expect(s.selectedIds).toEqual([]);
    expect(s.selectedId).toBeNull();
  });

  it("SET_SELECTION selects many items and ignores unknown ids", () => {
    const s = makeState([link("1", "A"), link("2", "B")]);
    const next = editorReducer(s, actions.setSelection(["1", "2", "nope"]));
    expect(next.selectedIds).toEqual(["1", "2"]);
    expect(next.selectedId).toBe("2");
  });

  it("DELETE_ITEM removes the id from the multi-selection", () => {
    let s = makeState([link("1", "A"), link("2", "B"), link("3", "C")]);
    s = editorReducer(s, actions.setSelection(["1", "2", "3"]));
    const next = editorReducer(s, actions.deleteItem("2"));
    expect(next.selectedIds).toEqual(["1", "3"]);
    expect(next.selectedId).toBe("3");
  });

  it("selectSelectedItems returns all selected items", () => {
    let s = makeState([link("1", "A"), link("2", "B"), link("3", "C")]);
    s = editorReducer(s, actions.setSelection(["1", "3"]));
    expect(selectSelectedItems(s).map(i => i.id)).toEqual(["1", "3"]);
  });

  it("hydration derives selectedIds from selectedId for legacy states", () => {
    const s = makeState();
    const legacy = { ...s, selectedId: "1", selectedIds: undefined } as unknown as ReturnType<typeof createInitialState>;
    const next = editorReducer(s, actions.hydrate(legacy));
    expect(next.selectedIds).toEqual(["1"]);
  });

  it("selection actions are not undoable", () => {
    let h = initHistory(makeState([link("1", "A"), link("2", "B")]));
    h = historyReducer(h, actions.setSelection(["1", "2"]));
    expect(canUndo(h)).toBe(false);
    expect(h.present.selectedIds).toEqual(["1", "2"]);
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
