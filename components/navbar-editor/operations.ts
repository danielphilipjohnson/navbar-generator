import type {
  NavItem,
  MegaNavItem,
  DropdownNavItem,
  MegaMenuColumn,
  MegaMenuLink,
  MegaMenuGridItem,
  MegaMenuFeatured,
  DropdownChild,
  SubSelection,
} from "./types";

export interface ClipboardData {
  kind: "item" | "column" | "link" | "child" | "grid-item" | "featured";
  item?: NavItem;
  column?: MegaMenuColumn;
  link?: MegaMenuLink;
  child?: DropdownChild;
  gridItem?: MegaMenuGridItem;
  featured?: MegaMenuFeatured;
}

let idCounter = 0;

export function freshId(prefix = "id"): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

function deepCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function deepCopyItem(item: NavItem): NavItem {
  const copy = deepCopy(item);
  copy.id = freshId("item");
  if (copy.type === "dropdown") {
    copy.children = copy.children.map(c => ({ ...c, id: freshId("child") }));
  }
  return copy;
}

export function duplicateItem(items: NavItem[], id: string): { items: NavItem[]; newId: string } | null {
  const index = items.findIndex(i => i.id === id);
  if (index === -1) return null;
  const copy = deepCopyItem(items[index]);
  const next = [...items];
  next.splice(index + 1, 0, copy);
  return { items: next, newId: copy.id };
}

export function pasteItem(items: NavItem[], data: ClipboardData, afterId: string | null): { items: NavItem[]; newId: string } | null {
  if (data.kind !== "item" || !data.item) return null;
  const copy = deepCopyItem(data.item);
  const next = [...items];
  const index = afterId ? next.findIndex(i => i.id === afterId) : -1;
  if (index === -1) next.push(copy);
  else next.splice(index + 1, 0, copy);
  return { items: next, newId: copy.id };
}

export function subLabel(item: NavItem, sub: SubSelection | null): string {
  if (!sub) return item.label;
  switch (sub.kind) {
    case "column": {
      if (item.type !== "mega") return item.label;
      return item.columns[sub.columnIndex]?.heading ?? "Column";
    }
    case "link": {
      if (item.type !== "mega") return item.label;
      return item.columns[sub.columnIndex]?.links[sub.linkIndex]?.label ?? "Link";
    }
    case "child": {
      if (item.type !== "dropdown") return item.label;
      return item.children.find(c => c.id === sub.childId)?.label ?? "Link";
    }
    case "grid-item": {
      if (item.type !== "mega") return item.label;
      return item.grid?.items[sub.gridIndex]?.title ?? "Grid item";
    }
    case "featured":
      return "Featured card";
  }
}

export function duplicateSub(item: NavItem, sub: SubSelection): { item: NavItem; select: SubSelection | null } | null {
  if (sub.kind === "column" && item.type === "mega") {
    const col = item.columns[sub.columnIndex];
    if (!col) return null;
    const columns = [...item.columns];
    columns.splice(sub.columnIndex + 1, 0, deepCopy(col));
    return { item: { ...item, columns }, select: { kind: "column", columnIndex: sub.columnIndex + 1 } };
  }
  if (sub.kind === "link" && item.type === "mega") {
    const col = item.columns[sub.columnIndex];
    const link = col?.links[sub.linkIndex];
    if (!col || !link) return null;
    const columns = item.columns.map((c, i) => {
      if (i !== sub.columnIndex) return c;
      const links = [...c.links];
      links.splice(sub.linkIndex + 1, 0, deepCopy(link));
      return { ...c, links };
    });
    return { item: { ...item, columns }, select: { kind: "link", columnIndex: sub.columnIndex, linkIndex: sub.linkIndex + 1 } };
  }
  if (sub.kind === "child" && item.type === "dropdown") {
    const index = item.children.findIndex(c => c.id === sub.childId);
    if (index === -1) return null;
    const copy = { ...deepCopy(item.children[index]), id: freshId("child") };
    const children = [...item.children];
    children.splice(index + 1, 0, copy);
    return { item: { ...item, children }, select: { kind: "child", childId: copy.id } };
  }
  if (sub.kind === "grid-item" && item.type === "mega" && item.grid) {
    const g = item.grid.items[sub.gridIndex];
    if (!g) return null;
    const items = [...item.grid.items];
    items.splice(sub.gridIndex + 1, 0, deepCopy(g));
    return { item: { ...item, grid: { ...item.grid, items } }, select: { kind: "grid-item", gridIndex: sub.gridIndex + 1 } };
  }
  return null;
}

export function deleteSub(item: NavItem, sub: SubSelection): { item: NavItem; select: SubSelection | null } | null {
  if (sub.kind === "column" && item.type === "mega") {
    if (!item.columns[sub.columnIndex]) return null;
    return { item: { ...item, columns: item.columns.filter((_, i) => i !== sub.columnIndex) }, select: null };
  }
  if (sub.kind === "link" && item.type === "mega") {
    const col = item.columns[sub.columnIndex];
    if (!col?.links[sub.linkIndex]) return null;
    const columns = item.columns.map((c, i) =>
      i === sub.columnIndex ? { ...c, links: c.links.filter((_, j) => j !== sub.linkIndex) } : c
    );
    return { item: { ...item, columns }, select: { kind: "column", columnIndex: sub.columnIndex } };
  }
  if (sub.kind === "child" && item.type === "dropdown") {
    if (!item.children.some(c => c.id === sub.childId)) return null;
    return { item: { ...item, children: item.children.filter(c => c.id !== sub.childId) }, select: null };
  }
  if (sub.kind === "grid-item" && item.type === "mega" && item.grid) {
    if (!item.grid.items[sub.gridIndex]) return null;
    return { item: { ...item, grid: { ...item.grid, items: item.grid.items.filter((_, i) => i !== sub.gridIndex) } }, select: null };
  }
  if (sub.kind === "featured" && item.type === "mega" && item.featured) {
    const rest = { ...item } as Partial<MegaNavItem>;
    delete rest.featured;
    return { item: rest as MegaNavItem, select: null };
  }
  return null;
}

export function copySub(item: NavItem, sub: SubSelection | null): ClipboardData | null {
  if (!sub) return { kind: "item", item: deepCopyItem(item) };
  if (sub.kind === "column" && item.type === "mega") {
    const col = item.columns[sub.columnIndex];
    return col ? { kind: "column", column: deepCopy(col) } : null;
  }
  if (sub.kind === "link" && item.type === "mega") {
    const link = item.columns[sub.columnIndex]?.links[sub.linkIndex];
    return link ? { kind: "link", link: deepCopy(link) } : null;
  }
  if (sub.kind === "child" && item.type === "dropdown") {
    const child = item.children.find(c => c.id === sub.childId);
    return child ? { kind: "child", child: deepCopy(child) } : null;
  }
  if (sub.kind === "grid-item" && item.type === "mega" && item.grid) {
    const g = item.grid.items[sub.gridIndex];
    return g ? { kind: "grid-item", gridItem: deepCopy(g) } : null;
  }
  if (sub.kind === "featured" && item.type === "mega" && item.featured) {
    return { kind: "featured", featured: deepCopy(item.featured) };
  }
  return null;
}

export function pasteSub(item: NavItem, target: SubSelection | null, data: ClipboardData): { item: NavItem; select: SubSelection | null } | null {
  if (data.kind === "column" && data.column && item.type === "mega") {
    const columns = [...item.columns];
    const at = target?.kind === "column" ? target.columnIndex + 1 : columns.length;
    columns.splice(at, 0, deepCopy(data.column));
    return { item: { ...item, columns }, select: { kind: "column", columnIndex: at } };
  }
  if (data.kind === "link" && data.link && item.type === "mega") {
    let ci: number;
    let at: number;
    if (target?.kind === "link") {
      ci = target.columnIndex;
      at = target.linkIndex + 1;
    } else if (target?.kind === "column") {
      ci = target.columnIndex;
      at = item.columns[ci]?.links.length ?? 0;
    } else if (item.columns.length > 0) {
      ci = 0;
      at = item.columns[0].links.length;
    } else {
      return null;
    }
    if (!item.columns[ci]) return null;
    const columns = item.columns.map((c, i) => {
      if (i !== ci) return c;
      const links = [...c.links];
      links.splice(at, 0, deepCopy(data.link as MegaMenuLink));
      return { ...c, links };
    });
    return { item: { ...item, columns }, select: { kind: "link", columnIndex: ci, linkIndex: at } };
  }
  if (data.kind === "child" && data.child && item.type === "dropdown") {
    const copy = { ...deepCopy(data.child), id: freshId("child") };
    const children = [...item.children];
    const index = target?.kind === "child" ? children.findIndex(c => c.id === target.childId) : -1;
    if (index === -1) children.push(copy);
    else children.splice(index + 1, 0, copy);
    return { item: { ...item, children }, select: { kind: "child", childId: copy.id } };
  }
  if (data.kind === "grid-item" && data.gridItem && item.type === "mega" && item.grid) {
    const items = [...item.grid.items];
    const at = target?.kind === "grid-item" ? target.gridIndex + 1 : items.length;
    items.splice(at, 0, deepCopy(data.gridItem));
    return { item: { ...item, grid: { ...item.grid, items } }, select: { kind: "grid-item", gridIndex: at } };
  }
  if (data.kind === "featured" && data.featured && item.type === "mega") {
    return { item: { ...item, featured: deepCopy(data.featured) }, select: { kind: "featured" } };
  }
  return null;
}

export function canPasteSub(item: NavItem, data: ClipboardData | null): boolean {
  if (!data) return false;
  switch (data.kind) {
    case "column":
    case "link":
    case "grid-item":
    case "featured":
      return item.type === "mega";
    case "child":
      return item.type === "dropdown";
    case "item":
      return false;
  }
}

export function canPasteAt(item: NavItem, target: SubSelection | null, data: ClipboardData | null): boolean {
  if (!data || data.kind === "item") return false;
  switch (data.kind) {
    case "column":
      return item.type === "mega";
    case "link":
      return item.type === "mega" && item.columns.length > 0 &&
        (target === null || target.kind === "link" || target.kind === "column");
    case "child":
      return item.type === "dropdown";
    case "grid-item":
      return item.type === "mega" && !!item.grid;
    case "featured":
      return item.type === "mega";
  }
}

export function itemMatchesQuery(item: NavItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  const hay: string[] = [item.label, item.href];
  if (item.type === "dropdown") {
    for (const c of item.children) hay.push(c.label, c.href);
  }
  if (item.type === "mega") {
    for (const col of item.columns) {
      hay.push(col.heading, col.desc ?? "");
      for (const l of col.links) hay.push(l.label, l.href, l.desc ?? "");
      if (col.feature) hay.push(col.feature.title, col.feature.desc ?? "");
    }
    if (item.grid) {
      hay.push(item.grid.heading ?? "");
      for (const g of item.grid.items) hay.push(g.title, g.desc ?? "");
    }
    if (item.featured) hay.push(item.featured.title, item.featured.desc ?? "");
  }
  return hay.some(h => h.toLowerCase().includes(q));
}

export function filterItemsByQuery(items: NavItem[], query: string): NavItem[] {
  if (!query.trim()) return items;
  return items.filter(i => itemMatchesQuery(i, query));
}

export type { DropdownNavItem };
