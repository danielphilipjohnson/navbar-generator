import { describe, it, expect } from "vitest";
import {
  deepCopyItem, duplicateItem, pasteItem, duplicateSub, deleteSub,
  copySub, pasteSub, canPasteAt, subLabel, itemMatchesQuery, filterItemsByQuery,
} from "./operations";
import type { NavItem, MegaNavItem, DropdownNavItem } from "./types";

const mega = (): MegaNavItem => ({
  id: "m1",
  label: "Products",
  href: "/products",
  type: "mega",
  columns: [
    { heading: "By Product", links: [{ label: "Product A", href: "/a" }, { label: "Product B", href: "/b" }] },
    { heading: "Resources", links: [{ label: "Docs", href: "/docs" }] },
  ],
  grid: { heading: "Products", items: [{ title: "Apps", href: "/apps" }] },
  featured: { title: "Featured" },
});

const dropdown = (): DropdownNavItem => ({
  id: "d1",
  label: "Resources",
  href: "/resources",
  type: "dropdown",
  children: [
    { id: "c1", label: "Blog", href: "/blog" },
    { id: "c2", label: "Guides", href: "/guides" },
  ],
});

const link = (id: string, label = id): NavItem => ({ id, label, href: `/${id}`, type: "link" });

describe("deepCopyItem", () => {
  it("assigns a new id to the item and its dropdown children", () => {
    const copy = deepCopyItem(dropdown());
    expect(copy.id).not.toBe("d1");
    if (copy.type === "dropdown") {
      expect(copy.children[0].id).not.toBe("c1");
      expect(copy.children[1].id).not.toBe("c2");
      expect(copy.children[0].label).toBe("Blog");
    } else {
      throw new Error("expected dropdown");
    }
  });

  it("does not mutate the original", () => {
    const original = dropdown();
    deepCopyItem(original);
    expect(original.id).toBe("d1");
    expect(original.children[0].id).toBe("c1");
  });
});

describe("duplicateItem", () => {
  it("inserts a copy directly after the original", () => {
    const items = [link("1", "Home"), link("2", "About")];
    const result = duplicateItem(items, "1");
    expect(result).not.toBeNull();
    expect(result!.items.map(i => i.label)).toEqual(["Home", "Home", "About"]);
    expect(result!.items[1].id).not.toBe("1");
    expect(result!.newId).toBe(result!.items[1].id);
  });

  it("returns null for an unknown id", () => {
    expect(duplicateItem([link("1")], "nope")).toBeNull();
  });
});

describe("pasteItem", () => {
  it("pastes an item clipboard after the target", () => {
    const data = copySub(link("9", "Copied"), null)!;
    const result = pasteItem([link("1", "Home"), link("2", "About")], data, "1");
    expect(result!.items.map(i => i.label)).toEqual(["Home", "Copied", "About"]);
  });

  it("appends when no target is given", () => {
    const data = copySub(link("9", "Copied"), null)!;
    const result = pasteItem([link("1", "Home")], data, null);
    expect(result!.items.map(i => i.label)).toEqual(["Home", "Copied"]);
  });

  it("rejects non-item clipboard data", () => {
    const data = copySub(mega(), { kind: "column", columnIndex: 0 })!;
    expect(pasteItem([link("1")], data, null)).toBeNull();
  });
});

describe("duplicateSub", () => {
  it("duplicates a mega menu column and selects the copy", () => {
    const result = duplicateSub(mega(), { kind: "column", columnIndex: 0 })!;
    const item = result.item as MegaNavItem;
    expect(item.columns).toHaveLength(3);
    expect(item.columns[1].heading).toBe("By Product");
    expect(item.columns[1].links).toHaveLength(2);
    expect(result.select).toEqual({ kind: "column", columnIndex: 1 });
  });

  it("duplicates a link within its column", () => {
    const result = duplicateSub(mega(), { kind: "link", columnIndex: 0, linkIndex: 0 })!;
    const item = result.item as MegaNavItem;
    expect(item.columns[0].links.map(l => l.label)).toEqual(["Product A", "Product A", "Product B"]);
    expect(result.select).toEqual({ kind: "link", columnIndex: 0, linkIndex: 1 });
  });

  it("duplicates a dropdown child with a fresh id", () => {
    const result = duplicateSub(dropdown(), { kind: "child", childId: "c1" })!;
    const item = result.item as DropdownNavItem;
    expect(item.children).toHaveLength(3);
    expect(item.children[1].label).toBe("Blog");
    expect(item.children[1].id).not.toBe("c1");
    expect(result.select).toEqual({ kind: "child", childId: item.children[1].id });
  });

  it("duplicates a grid item", () => {
    const result = duplicateSub(mega(), { kind: "grid-item", gridIndex: 0 })!;
    const item = result.item as MegaNavItem;
    expect(item.grid!.items).toHaveLength(2);
    expect(result.select).toEqual({ kind: "grid-item", gridIndex: 1 });
  });

  it("cannot duplicate the featured card", () => {
    expect(duplicateSub(mega(), { kind: "featured" })).toBeNull();
  });
});

describe("deleteSub", () => {
  it("deletes a column", () => {
    const result = deleteSub(mega(), { kind: "column", columnIndex: 0 })!;
    expect((result.item as MegaNavItem).columns).toHaveLength(1);
    expect(result.select).toBeNull();
  });

  it("deletes a link and selects the parent column", () => {
    const result = deleteSub(mega(), { kind: "link", columnIndex: 0, linkIndex: 0 })!;
    const item = result.item as MegaNavItem;
    expect(item.columns[0].links.map(l => l.label)).toEqual(["Product B"]);
    expect(result.select).toEqual({ kind: "column", columnIndex: 0 });
  });

  it("deletes a dropdown child", () => {
    const result = deleteSub(dropdown(), { kind: "child", childId: "c1" })!;
    expect((result.item as DropdownNavItem).children.map(c => c.id)).toEqual(["c2"]);
  });

  it("deletes the featured card", () => {
    const result = deleteSub(mega(), { kind: "featured" })!;
    expect((result.item as MegaNavItem).featured).toBeUndefined();
  });

  it("returns null for out-of-range targets", () => {
    expect(deleteSub(mega(), { kind: "column", columnIndex: 99 })).toBeNull();
    expect(deleteSub(mega(), { kind: "link", columnIndex: 0, linkIndex: 99 })).toBeNull();
  });
});

describe("copySub + pasteSub", () => {
  it("copies and pastes a column after the target column", () => {
    const data = copySub(mega(), { kind: "column", columnIndex: 1 })!;
    expect(data.kind).toBe("column");
    const result = pasteSub(mega(), { kind: "column", columnIndex: 0 }, data)!;
    const item = result.item as MegaNavItem;
    expect(item.columns.map(c => c.heading)).toEqual(["By Product", "Resources", "Resources"]);
    expect(result.select).toEqual({ kind: "column", columnIndex: 1 });
  });

  it("pastes a link into the target column", () => {
    const data = copySub(mega(), { kind: "link", columnIndex: 0, linkIndex: 0 })!;
    const result = pasteSub(mega(), { kind: "column", columnIndex: 1 }, data)!;
    const item = result.item as MegaNavItem;
    expect(item.columns[1].links.map(l => l.label)).toEqual(["Docs", "Product A"]);
    expect(result.select).toEqual({ kind: "link", columnIndex: 1, linkIndex: 1 });
  });

  it("pastes a link into the first column when no target is given", () => {
    const data = copySub(mega(), { kind: "link", columnIndex: 1, linkIndex: 0 })!;
    const result = pasteSub(mega(), null, data)!;
    const item = result.item as MegaNavItem;
    expect(item.columns[0].links.map(l => l.label)).toEqual(["Product A", "Product B", "Docs"]);
  });

  it("pastes a dropdown child with a fresh id", () => {
    const data = copySub(dropdown(), { kind: "child", childId: "c1" })!;
    const result = pasteSub(dropdown(), null, data)!;
    const item = result.item as DropdownNavItem;
    expect(item.children).toHaveLength(3);
    expect(item.children[2].label).toBe("Blog");
    expect(item.children[2].id).not.toBe("c1");
  });

  it("pastes a grid item", () => {
    const data = copySub(mega(), { kind: "grid-item", gridIndex: 0 })!;
    const result = pasteSub(mega(), null, data)!;
    expect((result.item as MegaNavItem).grid!.items).toHaveLength(2);
  });

  it("pastes a featured card", () => {
    const data = copySub(mega(), { kind: "featured" })!;
    const target = mega();
    delete target.featured;
    const result = pasteSub(target, null, data)!;
    expect((result.item as MegaNavItem).featured?.title).toBe("Featured");
  });

  it("rejects mismatched item types", () => {
    const columnData = copySub(mega(), { kind: "column", columnIndex: 0 })!;
    expect(pasteSub(dropdown(), null, columnData)).toBeNull();
    const childData = copySub(dropdown(), { kind: "child", childId: "c1" })!;
    expect(pasteSub(mega(), null, childData)).toBeNull();
  });
});

describe("canPasteAt", () => {
  it("allows item clipboard only at item level", () => {
    const data = copySub(link("1"), null)!;
    expect(canPasteAt(link("2"), null, data)).toBe(false);
  });

  it("allows column clipboard on mega items", () => {
    const data = copySub(mega(), { kind: "column", columnIndex: 0 })!;
    expect(canPasteAt(mega(), null, data)).toBe(true);
    expect(canPasteAt(dropdown(), null, data)).toBe(false);
  });

  it("allows link clipboard on mega items with columns", () => {
    const data = copySub(mega(), { kind: "link", columnIndex: 0, linkIndex: 0 })!;
    expect(canPasteAt(mega(), null, data)).toBe(true);
    expect(canPasteAt(mega(), { kind: "grid-item", gridIndex: 0 }, data)).toBe(false);
  });

  it("returns false for empty clipboard", () => {
    expect(canPasteAt(mega(), null, null)).toBe(false);
  });
});

describe("subLabel", () => {
  it("resolves labels for each sub kind", () => {
    const item = mega();
    expect(subLabel(item, null)).toBe("Products");
    expect(subLabel(item, { kind: "column", columnIndex: 1 })).toBe("Resources");
    expect(subLabel(item, { kind: "link", columnIndex: 0, linkIndex: 1 })).toBe("Product B");
    expect(subLabel(item, { kind: "grid-item", gridIndex: 0 })).toBe("Apps");
    expect(subLabel(item, { kind: "featured" })).toBe("Featured card");
    expect(subLabel(dropdown(), { kind: "child", childId: "c2" })).toBe("Guides");
  });
});

describe("search", () => {
  const items: NavItem[] = [link("1", "Home"), mega(), dropdown()];

  it("matches top-level labels and hrefs", () => {
    expect(itemMatchesQuery(items[0], "home")).toBe(true);
    expect(itemMatchesQuery(items[0], "/")).toBe(true);
    expect(itemMatchesQuery(items[0], "zzz")).toBe(false);
  });

  it("matches nested column, link, grid and child text", () => {
    expect(itemMatchesQuery(items[1], "by product")).toBe(true);
    expect(itemMatchesQuery(items[1], "docs")).toBe(true);
    expect(itemMatchesQuery(items[1], "apps")).toBe(true);
    expect(itemMatchesQuery(items[1], "featured")).toBe(true);
    expect(itemMatchesQuery(items[2], "blog")).toBe(true);
  });

  it("filters item lists", () => {
    expect(filterItemsByQuery(items, "products").map(i => i.id)).toEqual(["m1"]);
    expect(filterItemsByQuery(items, "")).toHaveLength(3);
    expect(filterItemsByQuery(items, "zzz")).toHaveLength(0);
  });
});
