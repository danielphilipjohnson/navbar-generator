import { useState } from "react";
import type { StructureNodeProps } from "./types";

export function StructureNode({ item, depth = 0 }: StructureNodeProps) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = (('children' in item && (item.children?.length ?? 0) > 0) || ('columns' in item && (item.columns?.length ?? 0) > 0));
  const indent = depth * 20;

  const typeColor: Record<string, string> = {
    link: "#6b7280",
    dropdown: "#8b5cf6",
    mega: "#6366f1",
  };

  const typeBadge: Record<string, string> = {
    link: "link",
    dropdown: "dropdown",
    mega: "mega",
  };

  return (
    <div style={{ marginLeft: indent }}>
      <div
        onClick={() => hasChildren && setExpanded(!expanded)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "7px 10px",
          borderRadius: 7,
          cursor: hasChildren ? "pointer" : "default",
          marginBottom: 2,
          background: depth === 0 ? "#f8f7ff" : "transparent",
          border: depth === 0 ? "1px solid #e0e0f8" : "none",
        }}
        onMouseEnter={e => { if (depth > 0) e.currentTarget.style.background = "#f9fafb" }}
        onMouseLeave={e => { if (depth > 0) e.currentTarget.style.background = "transparent" }}
      >
        {hasChildren && (
          <span style={{ fontSize: 10, color: "#a0a0b0", width: 12 }}>{expanded ? "▾" : "▸"}</span>
        )}
        {!hasChildren && <span style={{ width: 12 }} />}

        <span style={{
          fontSize: 14,
          fontWeight: depth === 0 ? 700 : 500,
          color: depth === 0 ? "#1a1a2e" : "#374151",
          flex: 1,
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
          {item.isCta ? "cta" : typeBadge[item.type] || "link"}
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
          {'columns' in item && item.columns ? (
            item.columns.map((col, ci) => (
              <div key={ci}>
                <div style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#9ca3af",
                  padding: "4px 10px",
                  marginTop: 4,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}>
                  {col.icon && <span>{col.icon}</span>}
                  {col.heading}
                </div>
                {col.desc && (
                  <div style={{ fontSize: 11, color: "#9ca3af", padding: "0 10px 4px" }}>{col.desc}</div>
                )}
                {((col.type === "feature" || col.type === "editorial" || col.type === "product") && col.feature) && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 10px", fontSize: 13, color: "#6366f1", fontWeight: 600 }}>
                    <span>★</span>
                    <span>{col.feature.title}</span>
                  </div>
                )}
                {!((col.type === "feature" || col.type === "editorial" || col.type === "product") && col.feature) && col.links.map((link, li) => (
                  <div key={li} style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "5px 10px",
                    fontSize: 13,
                    color: "#6b7280",
                    borderRadius: 5,
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  >
                    <span style={{ width: 12 }} />
                    <span style={{ flex: 1, display: "flex", alignItems: "center", gap: 6 }}>
                      {link.icon && <span>{link.icon}</span>}
                      {link.label}
                    </span>
                    {link.desc && <span style={{ fontSize: 11, color: "#d1d5db" }}>{link.desc}</span>}
                    <span style={{ fontSize: 11, color: "#d1d5db", fontFamily: "monospace" }}>{link.href}</span>
                  </div>
                ))}
              </div>
            ))
          ) : ('children' in item && item.children) ? (
            item.children.map((child) => (
              <StructureNode key={child.id} item={{ ...child, type: "link" }} depth={depth + 1} />
            ))
          ) : null}
          {'grid' in item && item.grid && item.grid.items.length > 0 && (
            <div>
              {item.grid.heading && (
                <div style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#9ca3af",
                  padding: "4px 10px",
                  marginTop: 4,
                }}>
                  {item.grid.heading}
                </div>
              )}
              {item.grid.items.map((g, gi) => (
                <div key={gi} style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "5px 10px",
                  fontSize: 13,
                  color: "#6b7280",
                  borderRadius: 5,
                }}>
                  <span>{g.icon || "🔹"}</span>
                  <span style={{ flex: 1, fontWeight: 500, color: "#374151" }}>{g.title}</span>
                  {g.desc && <span style={{ fontSize: 11, color: "#d1d5db" }}>{g.desc}</span>}
                </div>
              ))}
            </div>
          )}
          {'featured' in item && item.featured && (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "5px 10px",
              fontSize: 13,
              color: "#6366f1",
              fontWeight: 600,
              borderRadius: 5,
            }}>
              <span>★</span>
              <span>Featured: {item.featured.title}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

