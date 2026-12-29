import { useState } from "react";
import { ChevronDown, ChevronRight, Star, CircleDot, Link2, FolderOpen, LayoutGrid } from "lucide-react";
import type { StructureNodeProps, SubSelection, SelectOptions, MegaNavItem, DropdownNavItem } from "./types";
import { subSelectionEquals } from "./store";

const typeColor: Record<string, string> = {
  link: "#6b7280",
  dropdown: "#8b5cf6",
  mega: "#6366f1",
};

const typeIcon: Record<string, typeof Link2> = {
  link: Link2,
  dropdown: FolderOpen,
  mega: LayoutGrid,
};

export function StructureNode({ item, depth = 0, selectedId, selectedIds, selectedSub, onSelect, onContextMenuItem, searchQuery }: StructureNodeProps) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = (('children' in item && (item.children?.length ?? 0) > 0) || ('columns' in item && (item.columns?.length ?? 0) > 0));
  const indent = depth * 20;

  const isSelected = selectedIds ? selectedIds.includes(item.id) : selectedId === item.id;
  const isPrimary = selectedId === item.id;
  const sub = isPrimary ? selectedSub ?? null : null;

  const [prevSub, setPrevSub] = useState(sub);
  if (sub !== prevSub) {
    setPrevSub(sub);
    if (isPrimary && sub) setExpanded(true);
  }

  const select = (s: SubSelection | null, opts?: SelectOptions) => onSelect?.(item.id, s, opts);
  const isSubSelected = (s: SubSelection) => subSelectionEquals(sub, s);

  const query = searchQuery?.trim().toLowerCase() ?? "";
  const rowMatches = (text: string | undefined) => !!query && !!text && text.toLowerCase().includes(query);
  const ctx = (s: SubSelection | null) => (e: React.MouseEvent) => {
    if (!onContextMenuItem) return;
    e.preventDefault();
    e.stopPropagation();
    onContextMenuItem(e, item.id, s);
  };

  const rowStyle = (selected: boolean, clickable = true, searchMatched = false): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "7px 10px",
    borderRadius: 7,
    cursor: clickable ? "pointer" : "default",
    marginBottom: 2,
    background: selected ? "#eef2ff" : depth === 0 ? "#f8f7ff" : "transparent",
    border: depth === 0 ? `1px solid ${selected ? "#6366f1" : "#e0e0f8"}` : selected ? "1px solid #c7c2f5" : "1px solid transparent",
    boxShadow: selected ? "0 0 0 1px #6366f1" : "none",
    ...(searchMatched && !selected ? { outline: "2px dashed #f59e0b", outlineOffset: -2 } : {}),
  });

  const handleKey = (e: React.KeyboardEvent, fn: () => void) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };

  const mega = item.type === "mega" ? (item as MegaNavItem) : null;
  const dropdown = item.type === "dropdown" ? (item as DropdownNavItem) : null;
  const TypeIcon = typeIcon[item.type] || Link2;

  return (
    <div style={{ marginLeft: indent }}>
      <div
        role="button"
        tabIndex={0}
        aria-pressed={isSelected && !sub}
        onClick={e => select(null, { additive: e.metaKey || e.ctrlKey || e.shiftKey })}
        onContextMenu={ctx(null)}
        onKeyDown={e => handleKey(e, () => select(null))}
        style={rowStyle(isSelected && !sub, true, rowMatches(item.label) || rowMatches(item.href))}
        onMouseEnter={e => { if (!(isSelected && !sub) && depth > 0) e.currentTarget.style.background = "#f9fafb" }}
        onMouseLeave={e => { if (!(isSelected && !sub) && depth > 0) e.currentTarget.style.background = "transparent" }}
      >
        {hasChildren ? (
          <button
            onClick={e => { e.stopPropagation(); setExpanded(!expanded); }}
            onKeyDown={e => e.stopPropagation()}
            aria-label={expanded ? `Collapse ${item.label}` : `Expand ${item.label}`}
            aria-expanded={expanded}
            style={{ background: "none", border: "none", padding: 0, width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#a0a0b0", flexShrink: 0 }}
          >
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        ) : (
          <span style={{ width: 16, flexShrink: 0 }} />
        )}

        <TypeIcon size={13} color={typeColor[item.type] || "#6b7280"} style={{ flexShrink: 0 }} />

        <span style={{
          fontSize: 14,
          fontWeight: depth === 0 ? 700 : 500,
          color: depth === 0 ? "#1a1a2e" : "#374151",
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}>
          {item.isCta ? `CTA: ${item.label}` : item.label}
        </span>

        <span style={{
          fontSize: 10,
          fontWeight: 600,
          color: typeColor[item.type] || "#6b7280",
          background: `${typeColor[item.type] || "#6b7280"}18`,
          padding: "2px 7px",
          borderRadius: 20,
          letterSpacing: "0.04em",
        }}>
          {item.isCta ? "cta" : item.type}
        </span>

        <span style={{ fontSize: 11, color: "#9ca3af", fontFamily: "monospace" }}>
          {item.href}
        </span>
      </div>

      {expanded && hasChildren && (
        <div style={{
          marginLeft: 16,
          borderLeft: "2px solid #e0e0f0",
          paddingLeft: 12,
          marginTop: 2,
          marginBottom: 4,
        }}>
          {dropdown?.children.map((child) => {
            const childSub: SubSelection = { kind: "child", childId: child.id };
            const selected = isSubSelected(childSub);
            return (
              <div
                key={child.id}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                onClick={() => select(childSub)}
                onContextMenu={ctx(childSub)}
                onKeyDown={e => handleKey(e, () => select(childSub))}
                style={{ ...rowStyle(selected, true, rowMatches(child.label)), padding: "5px 10px", fontSize: 13, color: selected ? "#6366f1" : "#6b7280", fontWeight: selected ? 600 : 400 }}
                onMouseEnter={e => { if (!selected) e.currentTarget.style.background = "#f9fafb" }}
                onMouseLeave={e => { if (!selected) e.currentTarget.style.background = "transparent" }}
              >
                <span style={{ width: 12, flexShrink: 0 }} />
                <Link2 size={11} style={{ flexShrink: 0, opacity: 0.5 }} />
                <span style={{ flex: 1 }}>{child.label}</span>
                <span style={{ fontSize: 11, color: "#d1d5db", fontFamily: "monospace" }}>{child.href}</span>
              </div>
            );
          })}

          {mega?.columns.map((col, ci) => {
            const colSub: SubSelection = { kind: "column", columnIndex: ci };
            const colSelected = isSubSelected(colSub);
            const isFeatureCol = (col.type === "feature" || col.type === "editorial" || col.type === "product") && col.feature;
            return (
              <div key={ci}>
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={colSelected}
                  onClick={() => select(colSub)}
                  onContextMenu={ctx(colSub)}
                  onKeyDown={e => handleKey(e, () => select(colSub))}
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: colSelected ? "#6366f1" : "#9ca3af",
                    padding: "4px 10px",
                    marginTop: 4,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    borderRadius: 5,
                    cursor: "pointer",
                    background: colSelected ? "#eef2ff" : "transparent",
                    boxShadow: colSelected ? "0 0 0 1px #6366f1" : "none",
                    ...(!colSelected && rowMatches(col.heading) ? { outline: "2px dashed #f59e0b", outlineOffset: -2 } : {}),
                  }}
                  onMouseEnter={e => { if (!colSelected) e.currentTarget.style.background = "#f9fafb" }}
                  onMouseLeave={e => { if (!colSelected) e.currentTarget.style.background = "transparent" }}
                >
                  {col.icon && <span>{col.icon}</span>}
                  {col.heading}
                </div>
                {col.desc && (
                  <div style={{ fontSize: 11, color: "#9ca3af", padding: "0 10px 4px" }}>{col.desc}</div>
                )}
                {isFeatureCol && col.feature && (
                  <div
                    role="button"
                    tabIndex={0}
                    aria-pressed={colSelected}
                    onClick={() => select(colSub)}
                    onContextMenu={ctx(colSub)}
                    onKeyDown={e => handleKey(e, () => select(colSub))}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", fontSize: 13, color: colSelected ? "#6366f1" : "#8b5cf6", fontWeight: 600, borderRadius: 5, cursor: "pointer", background: colSelected ? "#eef2ff" : "transparent" }}
                  >
                    <Star size={12} style={{ flexShrink: 0 }} />
                    <span>{col.feature.title}</span>
                  </div>
                )}
                {!isFeatureCol && col.links.map((link, li) => {
                  const linkSub: SubSelection = { kind: "link", columnIndex: ci, linkIndex: li };
                  const selected = isSubSelected(linkSub);
                  return (
                    <div
                      key={li}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selected}
                      onClick={() => select(linkSub)}
                      onContextMenu={ctx(linkSub)}
                      onKeyDown={e => handleKey(e, () => select(linkSub))}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "5px 10px",
                        fontSize: 13,
                        color: selected ? "#6366f1" : "#6b7280",
                        fontWeight: selected ? 600 : 400,
                        borderRadius: 5,
                        cursor: "pointer",
                        background: selected ? "#eef2ff" : "transparent",
                        boxShadow: selected ? "0 0 0 1px #6366f1" : "none",
                        ...(!selected && rowMatches(link.label) ? { outline: "2px dashed #f59e0b", outlineOffset: -2 } : {}),
                      }}
                      onMouseEnter={e => { if (!selected) e.currentTarget.style.background = "#f9fafb" }}
                      onMouseLeave={e => { if (!selected) e.currentTarget.style.background = "transparent" }}
                    >
                      <span style={{ width: 12, flexShrink: 0 }} />
                      <span style={{ flex: 1, display: "flex", alignItems: "center", gap: 6 }}>
                        {link.icon && <span>{link.icon}</span>}
                        {link.label}
                      </span>
                      {link.desc && <span style={{ fontSize: 11, color: "#d1d5db" }}>{link.desc}</span>}
                      <span style={{ fontSize: 11, color: "#d1d5db", fontFamily: "monospace" }}>{link.href}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}

          {mega?.grid && mega.grid.items.length > 0 && (
            <div>
              {mega.grid.heading && (
                <div style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#9ca3af",
                  padding: "4px 10px",
                  marginTop: 4,
                }}>
                  {mega.grid.heading}
                </div>
              )}
              {mega.grid.items.map((g, gi) => {
                const gridSub: SubSelection = { kind: "grid-item", gridIndex: gi };
                const selected = isSubSelected(gridSub);
                return (
                  <div
                    key={gi}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected}
                    onClick={() => select(gridSub)}
                    onContextMenu={ctx(gridSub)}
                    onKeyDown={e => handleKey(e, () => select(gridSub))}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "5px 10px",
                      fontSize: 13,
                      color: selected ? "#6366f1" : "#6b7280",
                      borderRadius: 5,
                      cursor: "pointer",
                      background: selected ? "#eef2ff" : "transparent",
                      boxShadow: selected ? "0 0 0 1px #6366f1" : "none",
                      ...(!selected && rowMatches(g.title) ? { outline: "2px dashed #f59e0b", outlineOffset: -2 } : {}),
                    }}
                    onMouseEnter={e => { if (!selected) e.currentTarget.style.background = "#f9fafb" }}
                    onMouseLeave={e => { if (!selected) e.currentTarget.style.background = "transparent" }}
                  >
                    {g.icon ? <span>{g.icon}</span> : <CircleDot size={12} style={{ flexShrink: 0, opacity: 0.5 }} />}
                    <span style={{ flex: 1, fontWeight: selected ? 600 : 500, color: selected ? "#6366f1" : "#374151" }}>{g.title}</span>
                    {g.desc && <span style={{ fontSize: 11, color: "#d1d5db" }}>{g.desc}</span>}
                  </div>
                );
              })}
            </div>
          )}

          {mega?.featured && (
            <div
              role="button"
              tabIndex={0}
              aria-pressed={isSubSelected({ kind: "featured" })}
              onClick={() => select({ kind: "featured" })}
              onContextMenu={ctx({ kind: "featured" })}
              onKeyDown={e => handleKey(e, () => select({ kind: "featured" }))}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "5px 10px",
                fontSize: 13,
                color: isSubSelected({ kind: "featured" }) ? "#6366f1" : "#6366f1",
                fontWeight: 600,
                borderRadius: 5,
                cursor: "pointer",
                background: isSubSelected({ kind: "featured" }) ? "#eef2ff" : "transparent",
                boxShadow: isSubSelected({ kind: "featured" }) ? "0 0 0 1px #6366f1" : "none",
              }}
            >
              <Star size={12} style={{ flexShrink: 0 }} />
              <span>Featured: {mega.featured.title}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
