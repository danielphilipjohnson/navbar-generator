import type * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, CornerDownLeft, type LucideIcon } from "lucide-react";

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon?: LucideIcon;
  run: () => void;
}

export function CommandPalette({ commands, onClose }: { commands: PaletteCommand[]; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(c => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(i => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(i => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const cmd = filtered[activeIndex];
      if (cmd) {
        onClose();
        cmd.run();
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  const groups = [...new Set(filtered.map(c => c.group))];
  let flatIndex = -1;

  return (
    <div
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: "fixed", inset: 0, background: "rgba(15,15,30,0.45)", zIndex: 600, display: "flex", alignItems: "flex-start", justifyContent: "center", paddingTop: "12vh" }}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div style={{ width: "min(560px, 92vw)", background: "#fff", borderRadius: 14, boxShadow: "0 24px 80px rgba(0,0,0,0.3)", overflow: "hidden" }} onKeyDown={onKeyDown}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: "1px solid #e5e7eb" }}>
          <Search size={16} color="#9ca3af" style={{ flexShrink: 0 }} />
          <input
            autoFocus
            value={query}
            onChange={e => { setQuery(e.target.value); setActiveIndex(0); }}
            placeholder="Type a command or search nav items…"
            aria-label="Command palette input"
            style={{ flex: 1, border: "none", outline: "none", fontSize: 15, color: "#1a1a2e", background: "transparent", minWidth: 0 }}
          />
          <span style={{ fontSize: 10, color: "#9ca3af", border: "1px solid #e5e7eb", borderRadius: 4, padding: "2px 6px", flexShrink: 0 }}>ESC</span>
        </div>
        <div ref={listRef} style={{ maxHeight: 320, overflowY: "auto", padding: 6 }}>
          {filtered.length === 0 && (
            <div style={{ padding: 16, fontSize: 13, color: "#9ca3af", textAlign: "center" }}>No results</div>
          )}
          {groups.map(g => (
            <div key={g}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "#9ca3af", padding: "8px 10px 4px" }}>{g}</div>
              {filtered.filter(c => c.group === g).map(c => {
                flatIndex += 1;
                const idx = flatIndex;
                const active = idx === activeIndex;
                return (
                  <button
                    key={c.id}
                    data-index={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => { onClose(); c.run(); }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      width: "100%",
                      textAlign: "left",
                      padding: "8px 10px",
                      border: "none",
                      borderRadius: 8,
                      background: active ? "#eef2ff" : "transparent",
                      cursor: "pointer",
                    }}
                  >
                    {c.icon && <c.icon size={14} color={active ? "#6366f1" : "#6b7280"} style={{ flexShrink: 0 }} />}
                    <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: "#1a1a2e", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.label}</span>
                    {c.hint && <span style={{ fontSize: 11, color: "#9ca3af", flexShrink: 0 }}>{c.hint}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <div style={{ borderTop: "1px solid #f3f4f6", padding: "8px 16px", display: "flex", gap: 16, fontSize: 11, color: "#9ca3af" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><CornerDownLeft size={11} /> run</span>
          <span>↑↓ navigate</span>
          <span style={{ marginLeft: "auto" }}>Ctrl/K to toggle</span>
        </div>
      </div>
    </div>
  );
}
