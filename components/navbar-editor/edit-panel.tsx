import React, { useState } from "react";
import { GripVertical, Target, ChevronRight, X, ArrowRight, ListPlus, Search } from "lucide-react";
import type { EditPanelProps, DropdownNavItem, MegaNavItem } from "./types";
import { filterItemsByQuery } from "./operations";
import { Tooltip } from "./tooltip";
import { EmptyState } from "./empty-state";

export const typeColor: Record<string, string> = {
  link: "#6b7280",
  dropdown: "#8b5cf6",
  mega: "#6366f1",
};

export function EditPanel({ items, selectedIds, onSelectItem, onAddItem, onRemoveItem, onReorderItems, onContextMenuItem, searchQuery }: EditPanelProps) {
  const [newLabel, setNewLabel] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dropPosition, setDropPosition] = useState<"above" | "below" | null>(null);

  const visibleItems = filterItemsByQuery(items, searchQuery ?? "");
  const searching = !!searchQuery?.trim();

  const addItem = () => {
    if (!newLabel.trim()) return;
    onAddItem(newLabel);
    setNewLabel("");
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = "move";
    const ghost = document.createElement("div");
    ghost.style.position = "absolute";
    ghost.style.top = "-9999px";
    document.body.appendChild(ghost);
    e.dataTransfer.setDragImage(ghost, 0, 0);
    setTimeout(() => document.body.removeChild(ghost), 0);
  };
  const handleDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (id === dragId) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setDragOverId(id);
    setDropPosition(e.clientY < rect.top + rect.height / 2 ? "above" : "below");
  };
  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!dragId || dragId === targetId || !dropPosition) return;
    onReorderItems(dragId, targetId, dropPosition);
    setDragId(null); setDragOverId(null); setDropPosition(null);
  };
  const handleDragEnd = () => { setDragId(null); setDragOverId(null); setDropPosition(null); };

  // ── List view ──
  return (
    <div style={{ padding: "0 4px" }}>
      <div style={{ marginBottom: 16 }}>
        {items.length === 0 && !searching && (
          <EmptyState
            icon={ListPlus}
            title="No nav items yet"
            description="Add your first navigation item using the field below."
          />
        )}
        {visibleItems.map((item) => {
          const isDragging = dragId === item.id;
          const isOver = dragOverId === item.id;
          const isSelected = selectedIds.includes(item.id);
          const hasChildren = item.type === "mega" || item.type === "dropdown";

          return (
            <div key={item.id}>
              <div
                id={`nav-row-${item.id}`}
                draggable={!searching}
                onClick={e => {
                  const additive = e.metaKey || e.ctrlKey || e.shiftKey;
                  if (additive) onSelectItem(item.id, { additive: true });
                  else onSelectItem(isSelected ? null : item.id);
                }}
                onContextMenu={e => {
                  if (!onContextMenuItem) return;
                  e.preventDefault();
                  onContextMenuItem(e, item.id, null);
                }}
                onDragStart={e => handleDragStart(e, item.id)}
                onDragOver={e => handleDragOver(e, item.id)}
                onDrop={e => handleDrop(e, item.id)}
                onDragEnd={handleDragEnd}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 10px",
                  background: isSelected ? "#f5f3ff" : isDragging ? "#f0edff" : "#fff",
                  border: "1px solid",
                  borderColor: isSelected ? "#6366f1" : isDragging ? "#a5b4fc" : "#e5e7eb",
                  borderRadius: hasChildren ? "8px 8px 0 0" : 8,
                  marginBottom: hasChildren ? 0 : 6,
                  opacity: isDragging ? 0.4 : 1,
                  cursor: "pointer",
                  transition: "opacity 0.15s, border-color 0.15s, background 0.15s",
                  ...(isOver && dropPosition === "above" ? { boxShadow: "inset 0 2px 0 0 #6366f1" } :
                    isOver && dropPosition === "below" ? { boxShadow: "inset 0 -2px 0 0 #6366f1" } : {}),
                }}
              >
                <Tooltip label="Drag to reorder">
                  <span style={{ fontSize: 14, color: "#c4b5fd", cursor: "grab", userSelect: "none", display: "flex", alignItems: "center" }}><GripVertical size={14} /></span>
                </Tooltip>

                <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, color: "#1a1a2e", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 5 }}>
                  {item.isCta && <Target size={13} color="#6366f1" style={{ flexShrink: 0 }} />}
                  {item.label}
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

                <span style={{ color: "#c4b5fd", display: "flex", alignItems: "center" }}><ChevronRight size={13} /></span>

                <Tooltip label={`Remove ${item.label}`}>
                  <button onClick={e => { e.stopPropagation(); onRemoveItem(item.id); }} aria-label={`Remove ${item.label}`} style={{ background: "none", border: "none", cursor: "pointer", color: "#fca5a5", display: "flex", alignItems: "center", padding: 0 }}> <X size={14} /></button>
                </Tooltip>
              </div>

              {/* Sub-link preview strip */}
              {hasChildren && (
                <div
                  onClick={() => onSelectItem(item.id)}
                  style={{
                    background: isSelected ? "#ede9fe" : "#f8f7ff",
                    border: "1px solid",
                    borderColor: isSelected ? "#c7c2f5" : "#e0e0f8",
                    borderTop: "none",
                    borderRadius: "0 0 8px 8px",
                    padding: "6px 12px 7px 34px",
                    marginBottom: 6,
                    cursor: "pointer",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "4px 10px",
                    alignItems: "center",
                  }}
                  onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = "#ede9fe" }}
                  onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = "#f8f7ff" }}
                >
                  {item.type === "mega"
                    ? (item as MegaNavItem).columns?.flatMap(c => c.links).map((l, i, arr) => (
                      <span key={i} style={{ fontSize: 11, color: "#8b5cf6", fontWeight: 500 }}>{l.label}{i < arr.length - 1 ? " ·" : ""}</span>
                    ))
                    : (item as DropdownNavItem).children?.map((c, i, arr) => (
                      <span key={i} style={{ fontSize: 11, color: "#8b5cf6", fontWeight: 500 }}>{c.label}{i < arr.length - 1 ? " ·" : ""}</span>
                    ))
                  }
                  <span style={{ fontSize: 11, color: "#c4b5fd", marginLeft: "auto", display: "flex", alignItems: "center", gap: 3 }}>click to edit <ArrowRight size={11} /></span>
                </div>
              )}
            </div>
          );
        })}
        {searching && visibleItems.length === 0 && (
          <EmptyState
            icon={Search}
            title={`No matches for “${searchQuery}”`}
            description="Try a different label, URL or column name."
          />
        )}
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={newLabel}
          onChange={e => setNewLabel(e.target.value)}
          onKeyDown={e => e.key === "Enter" && addItem()}
          placeholder="Add nav item..."
          style={{ flex: 1, minWidth: 0, boxSizing: "border-box", padding: "8px 12px", border: "1px dashed #d1d5db", borderRadius: 8, fontSize: 14, outline: "none", color: "#374151" }}
        />
        <button onClick={addItem} style={{ flexShrink: 0, whiteSpace: "nowrap", background: "#6366f1", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
          + Add
        </button>
      </div>
    </div>
  );
}
