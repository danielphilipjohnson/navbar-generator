import { ChevronRight, Navigation } from "lucide-react";
import type { Breadcrumb } from "./store";
import type { SubSelection } from "./types";

export function Breadcrumbs({
  crumbs,
  onNavigate,
}: {
  crumbs: Breadcrumb[];
  onNavigate: (itemId: string, sub: SubSelection | null) => void;
}) {
  if (crumbs.length === 0) return null;
  return (
    <div
      aria-label="Selection path"
      style={{
        display: "flex",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 2,
        padding: "8px 16px",
        borderBottom: "1px solid #f3f4f6",
        background: "#fafaff",
      }}
    >
      <Navigation size={12} color="#9ca3af" style={{ marginRight: 4, flexShrink: 0 }} />
      {crumbs.map((crumb, i) => {
        const isLast = i === crumbs.length - 1;
        return (
          <span key={i} style={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
            {i > 0 && <ChevronRight size={12} color="#d1d5db" style={{ flexShrink: 0 }} />}
            <button
              onClick={() => !isLast && onNavigate(crumb.itemId, crumb.sub)}
              disabled={isLast}
              title={isLast ? undefined : `Select ${crumb.label}`}
              style={{
                background: "none",
                border: "none",
                padding: "2px 4px",
                borderRadius: 4,
                fontSize: 12,
                fontWeight: isLast ? 700 : 500,
                color: isLast ? "#1a1a2e" : "#6366f1",
                cursor: isLast ? "default" : "pointer",
                maxWidth: 160,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {crumb.label}
            </button>
          </span>
        );
      })}
    </div>
  );
}
