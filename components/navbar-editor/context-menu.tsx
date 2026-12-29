import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";

export interface ContextMenuEntry {
  label: string;
  icon?: LucideIcon;
  hint?: string;
  danger?: boolean;
  disabled?: boolean;
  run: () => void;
}

export function ContextMenu({ x, y, entries, onClose }: { x: number; y: number; entries: ContextMenuEntry[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", onClose);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", onClose);
    };
  }, [onClose]);

  const menuWidth = 230;
  const itemHeight = 32;
  const left = typeof window !== "undefined" ? Math.max(4, Math.min(x, window.innerWidth - menuWidth - 8)) : x;
  const top = typeof window !== "undefined" ? Math.max(4, Math.min(y, window.innerHeight - entries.length * itemHeight - 16)) : y;

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Context menu"
      style={{
        position: "fixed",
        left,
        top,
        width: menuWidth,
        background: "#fff",
        border: "1px solid #e5e7eb",
        borderRadius: 10,
        boxShadow: "0 12px 40px rgba(0,0,0,0.18)",
        zIndex: 500,
        padding: 5,
      }}
    >
      {entries.map((entry, i) => (
        <button
          key={i}
          role="menuitem"
          disabled={entry.disabled}
          onClick={() => {
            if (entry.disabled) return;
            onClose();
            entry.run();
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            textAlign: "left",
            padding: "7px 9px",
            border: "none",
            borderRadius: 6,
            background: "transparent",
            cursor: entry.disabled ? "default" : "pointer",
            fontSize: 13,
            fontWeight: 500,
            color: entry.disabled ? "#d1d5db" : entry.danger ? "#ef4444" : "#1a1a2e",
            opacity: entry.disabled ? 0.6 : 1,
          }}
          onMouseEnter={e => { if (!entry.disabled) e.currentTarget.style.background = entry.danger ? "#fef2f2" : "#f5f3ff"; }}
          onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
        >
          {entry.icon && <entry.icon size={13} style={{ flexShrink: 0, color: entry.disabled ? "#d1d5db" : entry.danger ? "#ef4444" : "#6b7280" }} />}
          <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.label}</span>
          {entry.hint && <span style={{ fontSize: 10, color: "#9ca3af", flexShrink: 0 }}>{entry.hint}</span>}
        </button>
      ))}
    </div>
  );
}
