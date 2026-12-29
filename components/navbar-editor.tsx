"use client"
import React, { useState, useRef, useEffect, useReducer, useSyncExternalStore } from "react";
import type {
  NavItem,
  Templates,
  DropdownNavItem,
  MegaNavItem,
  StructureNodeProps,
  EditPanelProps,
  InspectorPanelProps,
  ExportedNavItem,
  AppearanceSettings,
  NavbarLayout
} from "./navbar-editor/types";
import { NavbarPreview } from "./navbar-editor/navbar-preview";
import {
  EXAMPLE_TOKENS,
  DEFAULT_MAPPINGS,
  tokenClass,
  resolveTokenValue,
  SEMANTIC_SLOTS,
  type DesignTokens,
  type SemanticMappings,
  type SemanticSlot,
  type TokenValue,
} from "@/lib/design-tokens";
import { DropdownEditor } from "./navbar-editor/dropdown-editor";
import { MegaMenuEditor } from "./navbar-editor/mega-menu-editor";
import { CodePreviewSheet } from "./navbar-editor/code-preview-sheet";
import { historyReducer, initHistory, createInitialState, defaultAppearance, actions, historyActions, selectSelectedItem, canUndo, canRedo } from "./navbar-editor/store";
import { saveDraft, loadDraft } from "./navbar-editor/autosave";
import { downloadProject, importProjectFile } from "./navbar-editor/project-io";

const TEMPLATES: Templates = {
  simple: {
    name: "Simple Nav",
    icon: "—",
    items: [
      { id: "1", label: "Home", href: "/", type: "link" },
      { id: "2", label: "About", href: "/about", type: "link" },
      { id: "3", label: "Pricing", href: "/pricing", type: "link" },
      { id: "4", label: "Contact", href: "/contact", type: "link", isCta: true },
    ],
  },
  dropdown: {
    name: "Dropdown Nav",
    icon: "≡",
    items: [
      { id: "1", label: "Home", href: "/", type: "link" },
      {
        id: "2", label: "Products", href: "/products", type: "dropdown",
        children: [
          { id: "2-1", label: "Product A", href: "/products/a" },
          { id: "2-2", label: "Product B", href: "/products/b" },
          { id: "2-3", label: "Compare Plans", href: "/products/compare" },
        ],
      },
      { id: "3", label: "Pricing", href: "/pricing", type: "link" },
      { id: "4", label: "Book Demo", href: "/demo", type: "link", isCta: true },
    ],
  },
  mega: {
    name: "Mega Menu Nav",
    icon: "⊞",
    items: [
      { id: "1", label: "Home", href: "/", type: "link" },
      {
        id: "2", label: "Products", href: "/products", type: "mega",
        columns: [
          { heading: "By Product", desc: "Explore the platform", icon: "📦", links: [{ label: "Product A", href: "/products/a", desc: "Core platform", icon: "🚀" }, { label: "Product B", href: "/products/b", desc: "Advanced suite", icon: "🧩" }] },
          { heading: "Resources", desc: "Guides and comparisons", icon: "🗂️", links: [{ label: "Compare Plans", href: "/compare", desc: "See all features", icon: "⚖️" }, { label: "Docs", href: "/docs", desc: "Technical guides", icon: "📚" }] },
        ],
        featured: {
          badge: "New!",
          title: "Adaptive content",
          desc: "Explore the possibilities of adaptive content for yourself",
          ctaLabel: "Visit our demo site",
          ctaHref: "/demo",
          bg: "linear-gradient(135deg,#ec4899,#8b5cf6)",
        },
        grid: {
          heading: "Products",
          items: [
            { icon: "📝", title: "Form Builder", desc: "Forms with conditional logic", href: "/products/forms" },
            { icon: "📱", title: "Apps", desc: "No-code mobile apps", href: "/products/apps" },
            { icon: "🧮", title: "Tables", desc: "Collect and manage data", href: "/products/tables" },
            { icon: "✍️", title: "Sign", desc: "E-signatures on any device", href: "/products/sign" },
            { icon: "📄", title: "PDF Editor", desc: "Turn responses into PDFs", href: "/products/pdf" },
            { icon: "📊", title: "Reports", desc: "Analyze submissions", href: "/products/reports" },
          ],
        },
      },
      {
        id: "3", label: "Solutions", href: "/solutions", type: "mega",
        columns: [
          { heading: "By Team", desc: "Solutions for every department", icon: "👥", links: [{ label: "Engineering", href: "/solutions/eng", desc: "For dev teams", icon: "🛠️" }, { label: "Marketing", href: "/solutions/mkt", desc: "Growth tools", icon: "📈" }] },
          { heading: "By Industry", desc: "Tailored to your vertical", icon: "🏭", links: [{ label: "SaaS", href: "/solutions/saas", desc: "B2B companies", icon: "☁️" }, { label: "E-commerce", href: "/solutions/ecom", desc: "Retail brands", icon: "🛒" }] },
        ],
      },
      {
        id: "4", label: "Resources", href: "/resources", type: "dropdown",
        children: [
          { id: "4-1", label: "Blog", href: "/blog" },
          { id: "4-2", label: "Guides", href: "/guides" },
          { id: "4-3", label: "Case Studies", href: "/case-studies" },
        ],
      },
      { id: "5", label: "Pricing", href: "/pricing", type: "link" },
      { id: "6", label: "Book Demo", href: "/demo", type: "link", isCta: true },
    ],
  },
};

const omit = <T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> => {
  const result = { ...obj };
  keys.forEach(key => delete result[key]);
  return result;
};

const stripIds = (items: NavItem[]): ExportedNavItem[] => {
  return items.map(item => {
    if (item.type === 'dropdown') {
      const rest = omit(item, ['id']);
      return {
        ...rest,
        children: (item.children ?? []).map(c => omit(c, ['id']))
      };
    }
    return omit(item, ['id']);
  }) as ExportedNavItem[];
};

const TAILWIND_SPACING = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96];

const pxToTailwind = (px: number, axis: "p" | "px" | "py" | "m" = "p") => {
  const match = TAILWIND_SPACING.find(v => v === px);
  return match !== undefined ? `${axis}-${match}` : `${axis}-[${px}px]`;
};

const generateNavCode = (items: NavItem[], appearance: AppearanceSettings, mappings: SemanticMappings) => {
  const cleanItems = stripIds(items);
  const itemsJson = JSON.stringify(cleanItems, null, 2);
  const semanticClasses = [
    tokenClass("bg", mappings.navbarBackground),
    tokenClass("text", mappings.linkColor),
    tokenClass("hover", mappings.linkHover),
    tokenClass("bg", mappings.ctaBackground),
    tokenClass("text", mappings.ctaText),
    tokenClass("bg", mappings.menuSurface),
  ].filter(Boolean).join(" ");
  const navClass = [
    pxToTailwind(appearance.padding, "px"),
    appearance.paddingY ? pxToTailwind(appearance.paddingY, "py") : null,
    appearance.margin ? pxToTailwind(appearance.margin, "m") : null,
  ].filter(Boolean).join(" ");
  const appearanceJson = JSON.stringify(appearance, null, 2);
  return `/**
 * Navigation Configuration
 * Copy this into your Next.js project.
 * Navbar spacing uses Tailwind classes: nav container gets "${navClass}".
 */

export const navContainerClass = "${navClass}";

export const navAppearance = ${appearanceJson};

// Semantic classes reference the imported design tokens by name, so the
// exported navbar adapts automatically when the design system changes.
export const navSemanticClasses = "${semanticClasses}";

export const navItems = ${itemsJson};

export type NavItem = {
  label: string;
  href: string;
  type: "link" | "dropdown" | "mega";
  isCta?: boolean;
  visibleOnMobile?: boolean;
  visibleOnTablet?: boolean;
  children?: { label: string; href: string }[];
  columns?: {
    heading: string;
    desc?: string;
    icon?: string;
    type?: "links" | "rich" | "feature" | "editorial" | "product" | "blank";
    links: { label: string; href: string; desc?: string; icon?: string }[];
    feature?: {
      badge?: string;
      image?: string;
      title: string;
      desc?: string;
      ctaLabel?: string;
      ctaHref?: string;
      bg?: string;
    };
  }[];
  featured?: {
    badge?: string;
    image?: string;
    title: string;
    desc?: string;
    ctaLabel?: string;
    ctaHref?: string;
    bg?: string;
  };
  grid?: {
    heading?: string;
    items: { icon?: string; title: string; desc?: string; href?: string }[];
  };
};`;
};

function StructureNode({ item, depth = 0 }: StructureNodeProps) {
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

// ── Main edit panel ────────────────────────────────────────────
function EditPanel({ items, selectedId, onSelectItem, onAddItem, onRemoveItem, onReorderItems }: EditPanelProps) {
  const [newLabel, setNewLabel] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [dropPosition, setDropPosition] = useState<"above" | "below" | null>(null);

  const removeItem = (id: string) => {
    onRemoveItem(id);
    if (selectedId === id) onSelectItem(null);
  };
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
        {items.map((item) => {
          const isDragging = dragId === item.id;
          const isOver = dragOverId === item.id;
          const isSelected = selectedId === item.id;
          const hasChildren = item.type === "mega" || item.type === "dropdown";

          return (
            <div key={item.id}>
              <div
                id={`nav-row-${item.id}`}
                draggable
                onClick={() => onSelectItem(isSelected ? null : item.id)}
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
                <span style={{ fontSize: 14, color: "#c4b5fd", cursor: "grab", userSelect: "none" }} title="Drag to reorder">⠿</span>

                <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 600, color: "#1a1a2e", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.isCta ? `🎯 ${item.label}` : item.label}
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

                <span style={{ color: "#c4b5fd", fontSize: 13 }}>›</span>

                <button onClick={e => { e.stopPropagation(); removeItem(item.id); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#fca5a5", fontSize: 14 }}>✕</button>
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
                  <span style={{ fontSize: 11, color: "#c4b5fd", marginLeft: "auto" }}>click to edit →</span>
                </div>
              )}
            </div>
          );
        })}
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

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

const THEME_PRESETS: { name: string; accent: string; bg: string; theme: Partial<AppearanceSettings> }[] = [
  {
    name: "Modern SaaS", accent: "#6366f1", bg: "#ffffff",
    theme: {
      brandColor: "#6366f1", bgColor: "#ffffff", textColor: "#1a1a2e",
      hoverBg: "#f5f3ff", activeBg: "#eef2ff", borderColor: "#e5e7eb",
      fontFamily: "Inter", fontWeight: "500", borderRadius: 12, menuShadow: true, shadowIntensity: "Medium",
    },
  },
  {
    name: "Minimal", accent: "#111827", bg: "#ffffff",
    theme: {
      brandColor: "#111827", bgColor: "#ffffff", textColor: "#111827",
      hoverBg: "#f3f4f6", activeBg: "#e5e7eb", borderColor: "#e5e7eb",
      fontFamily: "Inter", fontWeight: "400", borderRadius: 4, menuShadow: false, shadowIntensity: "None",
    },
  },
  {
    name: "Corporate", accent: "#1e40af", bg: "#f8fafc",
    theme: {
      brandColor: "#1e40af", bgColor: "#f8fafc", textColor: "#1e293b",
      hoverBg: "#e0e7ff", activeBg: "#c7d2fe", borderColor: "#cbd5e1",
      fontFamily: "Inter", fontWeight: "600", borderRadius: 6, menuShadow: true, shadowIntensity: "Light",
    },
  },
  {
    name: "E-commerce", accent: "#ea580c", bg: "#fff7ed",
    theme: {
      brandColor: "#ea580c", bgColor: "#fff7ed", textColor: "#431407",
      hoverBg: "#ffedd5", activeBg: "#fed7aa", borderColor: "#fdba74",
      fontFamily: "DM Sans", fontWeight: "600", borderRadius: 10, menuShadow: true, shadowIntensity: "Strong",
    },
  },
  {
    name: "Editorial", accent: "#292524", bg: "#faf9f7",
    theme: {
      brandColor: "#292524", bgColor: "#faf9f7", textColor: "#292524",
      hoverBg: "#f5f5f4", activeBg: "#e7e5e4", borderColor: "#d6d3d1",
      fontFamily: "Georgia", fontWeight: "400", borderRadius: 2, menuShadow: false, shadowIntensity: "None",
    },
  },
];

type SettingField = {
  label: string;
  type: "text" | "number" | "color" | "select" | "toggle";
  appearanceKey: keyof AppearanceSettings;
  options?: string[];
  placeholder?: string;
};

const DESIGN_CATEGORIES: { id: string; label: string; icon: string; fields: SettingField[] }[] = [
  {
    id: "typography", label: "Typography", icon: "🔤",
    fields: [
      { label: "Font family", type: "select", appearanceKey: "fontFamily", options: ["Inter", "Sora", "DM Sans", "System UI", "Georgia", "JetBrains Mono"] },
      { label: "Font size", type: "number", appearanceKey: "fontSize" },
      { label: "Font weight", type: "select", appearanceKey: "fontWeight", options: ["400", "500", "600", "700", "800"] },
      { label: "Line height", type: "number", appearanceKey: "lineHeight" },
    ],
  },
  {
    id: "colours", label: "Colours", icon: "🎨",
    fields: [
      { label: "Background", type: "color", appearanceKey: "bgColor" },
      { label: "Text", type: "color", appearanceKey: "textColor" },
      { label: "Hover background", type: "color", appearanceKey: "hoverBg" },
      { label: "Active background", type: "color", appearanceKey: "activeBg" },
      { label: "Border", type: "color", appearanceKey: "borderColor" },
    ],
  },
  {
    id: "dimensions", label: "Dimensions", icon: "📏",
    fields: [
      { label: "Navbar height", type: "number", appearanceKey: "height" },
      { label: "Menu width", type: "number", appearanceKey: "menuWidth" },
      { label: "Navbar padding", type: "number", appearanceKey: "padding" },
    ],
  },
  {
    id: "positioning", label: "Positioning", icon: "↔️",
    fields: [
      { label: "Menu alignment", type: "select", appearanceKey: "menuAlignment", options: ["Left", "Centred", "Full-width", "Aligned to item"] },
    ],
  },
  {
    id: "borders", label: "Borders", icon: "⬜",
    fields: [
      { label: "Radius", type: "number", appearanceKey: "borderRadius" },
      { label: "Width", type: "number", appearanceKey: "borderWidth" },
      { label: "Colour", type: "color", appearanceKey: "borderColor" },
    ],
  },
  {
    id: "shadows", label: "Shadows", icon: "🌑",
    fields: [
      { label: "Menu shadow", type: "toggle", appearanceKey: "menuShadow" },
      { label: "Intensity", type: "select", appearanceKey: "shadowIntensity", options: ["None", "Light", "Medium", "Strong"] },
      { label: "Blur", type: "number", appearanceKey: "shadowBlur" },
    ],
  },
  {
    id: "animation", label: "Animation", icon: "✨",
    fields: [
      { label: "Effect", type: "select", appearanceKey: "animationEffect", options: ["Fade", "Slide", "Scale", "None"] },
      { label: "Duration (ms)", type: "number", appearanceKey: "animationDuration" },
    ],
  },
  {
    id: "behaviour", label: "Behaviour", icon: "🖱️",
    fields: [
      { label: "Open on", type: "select", appearanceKey: "openOn", options: ["Hover", "Click"] },
      { label: "Open delay (ms)", type: "number", appearanceKey: "openDelay" },
      { label: "Close behaviour", type: "select", appearanceKey: "closeBehaviour", options: ["On mouse leave", "On outside click", "On item click"] },
    ],
  },
];

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "7px 10px",
  border: "1px solid #e5e7eb",
  borderRadius: 7,
  fontSize: 13,
  color: "#374151",
  outline: "none",
  boxSizing: "border-box",
  background: "#fff",
};

const CATEGORY_META: Record<string, { group: string; icon: string; label: string }> = {
  themes: { group: "Design System", icon: "🖌️", label: "Theme Presets" },
  typography: { group: "Design System", icon: "🔤", label: "Typography" },
  colours: { group: "Design System", icon: "🎨", label: "Colours" },
  dimensions: { group: "Navbar", icon: "📐", label: "Layout" },
  positioning: { group: "Navbar", icon: "↔️", label: "Appearance" },
  borders: { group: "Navbar", icon: "⬜", label: "Borders" },
  shadows: { group: "Navbar", icon: "🌑", label: "Shadows" },
  behaviour: { group: "Responsive & Interaction", icon: "🖱️", label: "Behaviour" },
  animation: { group: "Responsive & Interaction", icon: "✨", label: "Animation" },
  accessibility: { group: "Advanced", icon: "♿", label: "Accessibility" },
  customcss: { group: "Advanced", icon: "</>", label: "Custom CSS" },
};
const GROUP_ORDER = ["Design System", "Navbar", "Responsive & Interaction", "Advanced"];

const LAYOUT_OPTIONS: { id: NavbarLayout; name: string }[] = [
  { id: "logo-left-links-right", name: "Logo left · Links right" },
  { id: "logo-left-links-centre", name: "Logo left · Links centre" },
  { id: "logo-centre-split", name: "Logo centre · Split links" },
  { id: "logo-left-links-left", name: "Logo left · Links left" },
];

function LayoutThumb({ id }: { id: NavbarLayout }) {
  const logo = <div style={{ width: 22, height: 7, borderRadius: 4, background: "#6366f1", flexShrink: 0 }} />;
  const link = <div style={{ width: 14, height: 4, borderRadius: 2, background: "#d1d5db" }} />;
  const cta = <div style={{ width: 18, height: 8, borderRadius: 4, background: "#6366f1", flexShrink: 0 }} />;
  const links = <div style={{ display: "flex", gap: 4 }}>{link}{link}{link}</div>;
  return (
    <div style={{ background: "#f8f8fb", border: "1px solid #ececf3", borderRadius: 7, padding: "8px 10px", display: "flex", alignItems: "center", gap: 6, height: 34 }}>
      {id === "logo-left-links-right" && <>{logo}<div style={{ flex: 1 }} />{links}{cta}</>}
      {id === "logo-left-links-centre" && <>{logo}<div style={{ flex: 1, display: "flex", justifyContent: "center" }}>{links}</div>{cta}</>}
      {id === "logo-centre-split" && <><div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>{link}{link}</div>{logo}<div style={{ flex: 1, display: "flex", justifyContent: "flex-start" }}>{link}{link}</div></>}
      {id === "logo-left-links-left" && <>{logo}{links}<div style={{ flex: 1 }} />{cta}</>}
    </div>
  );
}

function LayoutSelector({ appearance, onAppearanceField }: {
  appearance: AppearanceSettings;
  onAppearanceField: <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => void;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
        Navbar arrangement
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {LAYOUT_OPTIONS.map(o => {
          const selected = appearance.layout === o.id;
          return (
            <button
              key={o.id}
              onClick={() => onAppearanceField("layout", o.id)}
              style={{
                textAlign: "left",
                cursor: "pointer",
                border: "2px solid",
                borderColor: selected ? "#6366f1" : "#e5e7eb",
                borderRadius: 10,
                padding: 7,
                background: "#fff",
              }}
            >
              <LayoutThumb id={o.id} />
              <div style={{ fontSize: 10, fontWeight: 700, color: selected ? "#6366f1" : "#374151", marginTop: 6 }}>{o.name}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SpacingBox({ appearance, onAppearanceField }: {
  appearance: AppearanceSettings;
  onAppearanceField: <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => void;
}) {
  const num = (raw: string) => {
    const n = parseFloat(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  const input = (value: number, onChange: (n: number) => void, pos: React.CSSProperties) => (
    <input
      type="number"
      min={0}
      value={value}
      onChange={e => onChange(num(e.target.value))}
      style={{
        position: "absolute",
        width: 34,
        padding: "2px 0",
        textAlign: "center",
        fontSize: 11,
        border: "1px solid #e5e7eb",
        borderRadius: 5,
        outline: "none",
        color: "#374151",
        background: "#fff",
        ...pos,
      }}
    />
  );
  const edge = { top: -11, left: "50%", transform: "translateX(-50%)" } as React.CSSProperties;

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
        Spacing
      </div>
      {/* Margin */}
      <div style={{ position: "relative", border: "1px dashed #c7c2f5", borderRadius: 10, padding: "20px 26px" }}>
        <span style={{ position: "absolute", top: -7, left: 10, background: "#fff", padding: "0 6px", fontSize: 9, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" }}>Margin</span>
        {input(appearance.margin, v => onAppearanceField("margin", v), edge)}
        {input(appearance.margin, v => onAppearanceField("margin", v), { top: "50%", left: -12, transform: "translateY(-50%)" })}
        {input(appearance.margin, v => onAppearanceField("margin", v), { top: "50%", right: -12, transform: "translateY(-50%)" })}
        {input(appearance.margin, v => onAppearanceField("margin", v), { bottom: -11, left: "50%", transform: "translateX(-50%)" })}
        {/* Padding */}
        <div style={{ position: "relative", border: "1px solid #6366f1", borderRadius: 8, background: "#f5f3ff", padding: "20px 26px" }}>
          <span style={{ position: "absolute", top: -7, left: 10, background: "#f5f3ff", padding: "0 6px", fontSize: 9, fontWeight: 700, color: "#6366f1", textTransform: "uppercase", letterSpacing: "0.06em" }}>Padding</span>
          {input(appearance.paddingY, v => onAppearanceField("paddingY", v), edge)}
          {input(appearance.padding, v => onAppearanceField("padding", v), { top: "50%", left: -12, transform: "translateY(-50%)" })}
          {input(appearance.padding, v => onAppearanceField("padding", v), { top: "50%", right: -12, transform: "translateY(-50%)" })}
          {input(appearance.paddingY, v => onAppearanceField("paddingY", v), { bottom: -11, left: "50%", transform: "translateX(-50%)" })}
          <div style={{ height: 22, borderRadius: 11, background: "#c7c2f5" }} />
        </div>
      </div>
    </div>
  );
}

function TokenField({ label, value, tokens, onChange }: {
  label: string;
  value: TokenValue;
  tokens: DesignTokens;
  onChange: (v: TokenValue) => void;
}) {
  const mode = value.kind === "custom" ? "custom" : "token";
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5 }}>
        {label}
      </label>
      <div style={{ display: "inline-flex", background: "#f4f4f8", borderRadius: 7, padding: 2, marginBottom: 8 }}>
        {(["token", "custom"] as const).map(m => (
          <button
            key={m}
            onClick={() => onChange(m === "token" ? { kind: "token", token: Object.keys(tokens.colors)[0] ?? "" } : { kind: "custom", value: "#6366f1" })}
            style={{
              border: "none",
              borderRadius: 5,
              padding: "4px 10px",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              background: mode === m ? "#fff" : "transparent",
              color: mode === m ? "#1a1a2e" : "#9ca3af",
              boxShadow: mode === m ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
            }}
          >
            {m === "token" ? "Design token" : "Custom value"}
          </button>
        ))}
      </div>
      {mode === "token" ? (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{
              width: 22, height: 22, borderRadius: 6, flexShrink: 0,
              background: value.kind === "token" ? tokens.colors[value.token] ?? "#e5e7eb" : "#e5e7eb",
              border: "1px solid #e5e7eb",
            }} />
            <select
              value={value.kind === "token" ? value.token : ""}
              onChange={e => onChange({ kind: "token", token: e.target.value })}
              style={inputStyle}
            >
              {Object.keys(tokens.colors).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <span title="Linked to your imported design system" style={{ color: "#9ca3af", fontSize: 12 }}>🔗</span>
          </div>
          <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 5 }}>
            Linked to your imported design system.
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="color"
            value={value.kind === "custom" ? value.value : "#6366f1"}
            onChange={e => onChange({ kind: "custom", value: e.target.value })}
            style={{ width: 36, height: 30, borderRadius: 6, border: "1px solid #e5e7eb", cursor: "pointer" }}
          />
          <span style={{ fontSize: 12, color: "#6b7280", fontFamily: "monospace" }}>
            {value.kind === "custom" ? value.value : ""}
          </span>
        </div>
      )}
    </div>
  );
}

function DesignSettingsPanel({ appearance, onAppearanceField, onApplyTheme, tokens, mappings, onMappingChange, colorSettings, onColorSettingChange }: {
  appearance: AppearanceSettings;
  onAppearanceField: <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => void;
  onApplyTheme: (theme: Partial<AppearanceSettings>) => void;
  tokens: DesignTokens;
  mappings: SemanticMappings;
  onMappingChange: (slot: SemanticSlot, value: TokenValue) => void;
  colorSettings: Record<string, TokenValue>;
  onColorSettingChange: (label: string, value: TokenValue) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [preset, setPreset] = useState("Modern SaaS");
  const [importFormat, setImportFormat] = useState("v4");
  const [importText, setImportText] = useState("");
  const allIds = ["themes", ...DESIGN_CATEGORIES.map(c => c.id), "accessibility", "customcss"];
  const sections = GROUP_ORDER.map(group => ({ group, items: allIds.filter(id => CATEGORY_META[id].group === group) }));
  const active = DESIGN_CATEGORIES.find(c => c.id === openId);

  const renderField = (field: SettingField) => {
    const raw = appearance[field.appearanceKey];
    const strVal = String(raw);
    const setVal = (v: string | number | boolean) => onAppearanceField(field.appearanceKey, v as never);

    return (
      <div key={field.label} style={{ marginBottom: 14 }}>
        <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5 }}>
          {field.label}
        </label>
        {field.type === "color" ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="color"
              value={strVal}
              onChange={e => setVal(e.target.value)}
              style={{ width: 36, height: 30, borderRadius: 6, border: "1px solid #e5e7eb", cursor: "pointer" }}
            />
            <span style={{ fontSize: 12, color: "#6b7280", fontFamily: "monospace" }}>{strVal}</span>
          </div>
        ) : field.type === "select" ? (
          <select value={strVal} onChange={e => setVal(e.target.value)} style={inputStyle}>
            {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : field.type === "toggle" ? (
          <button
            onClick={() => setVal(!(raw as boolean))}
            style={{
              ...inputStyle,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              cursor: "pointer",
              fontWeight: 600,
              color: raw ? "#6366f1" : "#374151",
            }}
          >
            {raw ? "On" : "Off"}
            <span style={{
              width: 32, height: 18, borderRadius: 10, background: raw ? "#6366f1" : "#d1d5db",
              position: "relative", display: "inline-block", transition: "background 0.15s",
            }}>
              <span style={{
                position: "absolute", top: 2, left: raw ? 16 : 2, width: 14, height: 14,
                borderRadius: "50%", background: "#fff", transition: "left 0.15s",
              }} />
            </span>
          </button>
        ) : (
          <input
            type={field.type === "number" ? "number" : "text"}
            value={strVal}
            onChange={e => {
              if (field.type === "number") {
                const n = parseFloat(e.target.value);
                if (Number.isFinite(n) && n >= 0) setVal(n);
              } else {
                setVal(e.target.value);
              }
            }}
            placeholder={field.placeholder}
            style={inputStyle}
          />
        )}
      </div>
    );
  };

  const openContent = openId === "themes" ? (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 20 }}>
        {THEME_PRESETS.map(p => (
          <button
            key={p.name}
            onClick={() => { setPreset(p.name); onApplyTheme(p.theme); }}
            style={{
              textAlign: "left",
              cursor: "pointer",
              border: "2px solid",
              borderColor: preset === p.name ? p.accent : "#e5e7eb",
              borderRadius: 10,
              padding: 8,
              background: "#fff",
            }}
          >
            <div style={{
              height: 30,
              borderRadius: 6,
              background: p.bg,
              border: "1px solid #e5e7eb",
              display: "flex",
              alignItems: "center",
              gap: 5,
              padding: "0 7px",
              marginBottom: 6,
            }}>
              <div style={{ width: 22, height: 7, borderRadius: 4, background: p.accent }} />
              <div style={{ width: 14, height: 4, borderRadius: 2, background: "#d1d5db" }} />
              <div style={{ width: 14, height: 4, borderRadius: 2, background: "#d1d5db" }} />
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#374151" }}>{p.name}</div>
          </button>
        ))}
      </div>

      {/* Import design system (presentational for now) */}
      <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 2 }}>Import design system</div>
      <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 10 }}>Use your existing website&apos;s design tokens.</div>
      {([
        ["v4", "Tailwind CSS v4 — CSS theme", true],
        ["v3", "Tailwind CSS v3 — configuration", false],
        ["cssvars", "CSS custom properties", false],
        ["tokens", "Design tokens JSON", false],
      ] as const).map(([id, label, enabled]) => (
        <label
          key={id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "4px 0",
            fontSize: 13,
            fontWeight: 500,
            color: enabled ? "#1a1a2e" : "#d1d5db",
            cursor: enabled ? "pointer" : "not-allowed",
          }}
        >
          <input
            type="radio"
            name="import-format"
            checked={importFormat === id}
            disabled={!enabled}
            onChange={() => enabled && setImportFormat(id)}
            style={{ accentColor: "#6366f1", cursor: enabled ? "pointer" : "not-allowed" }}
          />
          {label}
        </label>
      ))}

      <div style={{
        marginTop: 12,
        border: "1px dashed #d1d5db",
        borderRadius: 10,
        padding: "18px 12px",
        textAlign: "center",
        color: "#6b7280",
      }}>
        <div style={{ fontSize: 18, marginBottom: 4 }}>⬆</div>
        <div style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>Import theme file</div>
        <div style={{ fontSize: 11, color: "#9ca3af" }}>app.css, globals.css, theme.css</div>
      </div>

      <div style={{ fontSize: 12, color: "#9ca3af", margin: "12px 0 6px" }}>Or paste your configuration</div>
      <textarea
        value={importText}
        onChange={e => setImportText(e.target.value)}
        placeholder={"@theme {\n  --color-brand: #6366f1;\n}"}
        rows={4}
        style={{
          width: "100%",
          boxSizing: "border-box",
          padding: "8px 10px",
          border: "1px solid #e5e7eb",
          borderRadius: 8,
          fontFamily: "monospace",
          fontSize: 12,
          color: "#374151",
          outline: "none",
          resize: "vertical",
          background: "#fff",
        }}
      />

      {/* Map design tokens */}
      <div style={{ marginTop: 20, borderTop: "1px solid #f3f4f6", paddingTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e" }}>Map design tokens</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: "#16a34a", background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "2px 8px", borderRadius: 20 }}>
            Example import
          </span>
        </div>

        <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 6 }}>Imported colour palette</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          {Object.entries(tokens.colors).map(([name, hex]) => (
            <div key={name} style={{ width: 56 }}>
              <div style={{ height: 34, borderRadius: 8, background: hex, border: "1px solid #e5e7eb" }} />
              <div style={{ fontSize: 10, fontWeight: 600, color: "#374151", marginTop: 4 }}>{name}</div>
              <div style={{ fontSize: 9, color: "#9ca3af", fontFamily: "monospace" }}>{hex}</div>
            </div>
          ))}
        </div>

        {SEMANTIC_SLOTS.map(({ slot, label }) => {
          const mv = mappings[slot];
          return (
            <div key={slot} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span style={{
                width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                background: resolveTokenValue(mv, tokens) ?? "#e5e7eb",
                border: "1px solid #e5e7eb",
              }} />
              <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: "#374151" }}>{label}</span>
              <select
                value={mv.kind === "token" ? mv.token : ""}
                onChange={e => onMappingChange(slot, e.target.value ? { kind: "token", token: e.target.value } : { kind: "inherit" })}
                style={{ ...inputStyle, width: 140 }}
              >
                <option value="">Inherit theme</option>
                {Object.keys(tokens.colors).map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          );
        })}

        <div style={{ fontSize: 11, color: "#9ca3af", margin: "12px 0 6px" }}>Live preview</div>
        <div style={{
          borderRadius: 10,
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          gap: 12,
          background: resolveTokenValue(mappings.navbarBackground, tokens) ?? "#fff",
          border: "1px solid #e5e7eb",
        }}>
          <span style={{ fontWeight: 800, fontSize: 13, color: resolveTokenValue(mappings.linkColor, tokens) ?? "#1a1a2e" }}>
            acme<span style={{ color: resolveTokenValue(mappings.ctaBackground, tokens) ?? "#6366f1" }}>.</span>
          </span>
          <span style={{ fontSize: 12, color: resolveTokenValue(mappings.linkColor, tokens) ?? "#374151" }}>Home</span>
          <span style={{ fontSize: 12, color: resolveTokenValue(mappings.linkHover, tokens) ?? "#6366f1" }}>Products</span>
          <span style={{
            marginLeft: "auto",
            fontSize: 12,
            fontWeight: 600,
            color: resolveTokenValue(mappings.ctaText, tokens) ?? "#fff",
            background: resolveTokenValue(mappings.ctaBackground, tokens) ?? "#6366f1",
            borderRadius: 8,
            padding: "5px 12px",
          }}>
            Contact
          </span>
        </div>
      </div>
    </div>
  ) : active ? (
    <>
      {openId === "dimensions" && (
        <>
          <LayoutSelector appearance={appearance} onAppearanceField={onAppearanceField} />
          <SpacingBox appearance={appearance} onAppearanceField={onAppearanceField} />
        </>
      )}
      {active.fields.map(field =>
        field.type === "color" && openId === "colours" ? (
          <TokenField
            key={field.label}
            label={field.label}
            value={colorSettings[field.label] ?? { kind: "inherit" }}
            tokens={tokens}
            onChange={v => onColorSettingChange(field.label, v)}
          />
        ) : (
          renderField(field)
        )
      )}
    </>
  ) : (
    <div style={{ fontSize: 13, color: "#9ca3af" }}>Coming soon.</div>
  );

  return (
    <div>
      {/* Flyout menu that appears over the list */}
      {openId && (
        <div style={{
          position: "absolute",
          inset: 0,
          background: "#fff",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
        }}>
          <div style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 16px",
            borderBottom: "1px solid #f3f4f6",
          }}>
            <button
              onClick={() => setOpenId(null)}
              aria-label="Back"
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "#f4f4f8",
                border: "none",
                cursor: "pointer",
                color: "#374151",
                fontSize: 15,
                lineHeight: 1,
              }}
            >
              ‹
            </button>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e" }}>
              {CATEGORY_META[openId].icon} {CATEGORY_META[openId].label}
            </span>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
            {openContent}
          </div>
        </div>
      )}

      <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
        Design Settings
      </div>

      {sections.map(section => (
        <div key={section.group} style={{ marginBottom: 14 }}>
          <div style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#9ca3af",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            marginBottom: 4,
            paddingLeft: 10,
          }}>
            {section.group}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {section.items.map(id => (
              <button
                key={id}
                onClick={() => setOpenId(id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 7,
                  cursor: "pointer",
                  border: "none",
                  background: "transparent",
                  color: "#374151",
                  fontSize: 13,
                  fontWeight: 600,
                  textAlign: "left",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#f9fafb" }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent" }}
              >
                <span>{CATEGORY_META[id].icon}</span>
                <span style={{ flex: 1 }}>{CATEGORY_META[id].label}</span>
                <span style={{ color: "#c4b5fd", fontSize: 13 }}>›</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const typeColor: Record<string, string> = {
  link: "#6b7280",
  dropdown: "#8b5cf6",
  mega: "#6366f1",
};

function InspectorPanel({ item, onUpdate, onChangeType, onDelete, onClose }: InspectorPanelProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 16px",
        borderBottom: "1px solid #f3f4f6",
        background: "#fff",
      }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>
          Inspector
        </span>
        <button
          onClick={onClose}
          aria-label="Close inspector"
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: "#f4f4f8",
            border: "none",
            cursor: "pointer",
            color: "#374151",
            fontSize: 16,
            lineHeight: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          ✕
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1a2e", marginBottom: 6 }}>
        {item.isCta ? `🎯 ${item.label}` : item.label}
      </div>
      <span style={{
        fontSize: 10,
        fontWeight: 600,
        color: typeColor[item.type] || "#6b7280",
        background: `${typeColor[item.type] || "#6b7280"}18`,
        padding: "2px 7px",
        borderRadius: 20,
        letterSpacing: "0.04em",
      }}>
        {item.type}
      </span>

      <div style={{ marginTop: 16, borderTop: "1px solid #f3f4f6", paddingTop: 12 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5 }}>Label</label>
          <input
            value={item.label}
            onChange={e => onUpdate({ ...item, label: e.target.value })}
            style={inputStyle}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5 }}>URL</label>
          <input
            value={item.href}
            onChange={e => onUpdate({ ...item, href: e.target.value })}
            placeholder="/path"
            style={inputStyle}
          />
        </div>
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5 }}>Type</label>
          <select
            value={item.type}
            onChange={e => onChangeType(item.id, e.target.value)}
            style={inputStyle}
          >
            <option value="link">Link</option>
            <option value="dropdown">Dropdown</option>
            <option value="mega">Mega menu</option>
          </select>
        </div>
        <button
          onClick={() => onUpdate({ ...item, isCta: !item.isCta })}
          style={{
            ...inputStyle,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            cursor: "pointer",
            fontWeight: 600,
            color: item.isCta ? "#6366f1" : "#374151",
            marginBottom: 12,
          }}
        >
          CTA button
          <span style={{
            width: 32, height: 18, borderRadius: 10, background: item.isCta ? "#6366f1" : "#d1d5db",
            position: "relative", display: "inline-block", transition: "background 0.15s",
          }}>
            <span style={{
              position: "absolute", top: 2, left: item.isCta ? 16 : 2, width: 14, height: 14,
              borderRadius: "50%", background: "#fff", transition: "left 0.15s",
            }} />
          </span>
        </button>

        {([["visibleOnMobile", "Visible on mobile"], ["visibleOnTablet", "Visible on tablet"]] as const).map(([key, label]) => (
          <label
            key={key}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              cursor: "pointer",
              fontSize: 13,
              fontWeight: 600,
              color: "#374151",
              padding: "8px 10px",
              border: "1px solid #e5e7eb",
              borderRadius: 7,
              marginBottom: 8,
            }}
          >
            {label}
            <input
              type="checkbox"
              checked={item[key] !== false}
              onChange={e => onUpdate({ ...item, [key]: e.target.checked } as NavItem)}
              style={{ width: 16, height: 16, accentColor: "#6366f1", cursor: "pointer" }}
            />
          </label>
        ))}
      </div>

      {item.type === "dropdown" && (
        <div style={{ borderTop: "1px solid #f3f4f6", paddingTop: 4 }}>
          <DropdownEditor item={item} onUpdate={onUpdate} />
        </div>
      )}
      {item.type === "mega" && (
        <div style={{ borderTop: "1px solid #f3f4f6", paddingTop: 4 }}>
          <MegaMenuEditor item={item} onUpdate={onUpdate} />
        </div>
      )}

      <button
        onClick={() => onDelete(item.id)}
        style={{
          width: "100%",
          marginTop: 16,
          padding: "8px 12px",
          background: "#fff",
          border: "1px solid #fecaca",
          borderRadius: 8,
          color: "#ef4444",
          fontSize: 13,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        Delete item
      </button>
      </div>
    </div>
  );
}

function TemplateThumb({ id }: { id: string }) {
  const linkBar = <div style={{ width: 16, height: 4, borderRadius: 2, background: "#d1d5db" }} />;
  return (
    <div style={{
      background: "#f8f8fb",
      border: "1px solid #ececf3",
      borderRadius: 8,
      padding: "10px 12px",
      overflow: "hidden",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
        <div style={{ width: 20, height: 6, borderRadius: 3, background: "#6366f1" }} />
        <div style={{ display: "flex", gap: 5, marginLeft: 6 }}>{linkBar}{linkBar}{linkBar}</div>
        <div style={{ width: 22, height: 8, borderRadius: 4, background: "#6366f1", marginLeft: "auto" }} />
      </div>
      {id !== "simple" && (
        <div style={{
          margin: "8px 0 0 34px",
          background: "#fff",
          border: "1px solid #e5e7eb",
          borderRadius: 6,
          padding: 7,
          display: "flex",
          gap: 8,
        }}>
          {id === "dropdown" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 4, width: 56 }}>
              <div style={{ width: "100%", height: 4, borderRadius: 2, background: "#c7c2f5" }} />
              <div style={{ width: "80%", height: 4, borderRadius: 2, background: "#e5e7eb" }} />
              <div style={{ width: "90%", height: 4, borderRadius: 2, background: "#e5e7eb" }} />
            </div>
          ) : (
            <>
              {[0, 1, 2].map(c => (
                <div key={c} style={{ display: "flex", flexDirection: "column", gap: 4, flex: 1 }}>
                  <div style={{ width: "70%", height: 4, borderRadius: 2, background: "#c7c2f5" }} />
                  <div style={{ width: "100%", height: 3, borderRadius: 2, background: "#e5e7eb" }} />
                  <div style={{ width: "85%", height: 3, borderRadius: 2, background: "#e5e7eb" }} />
                  <div style={{ width: "90%", height: 3, borderRadius: 2, background: "#e5e7eb" }} />
                </div>
              ))}
              <div style={{ width: 40, borderRadius: 5, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", flexShrink: 0 }} />
            </>
          )}
        </div>
      )}
    </div>
  );
}

function TemplatesPanel({ selectedTemplate, onSelect }: { selectedTemplate: string; onSelect: (key: string) => void }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
        Navigation templates
      </div>
      <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 12 }}>
        Choose a starting structure.
      </div>
      {Object.entries(TEMPLATES).map(([key, t]) => {
        const selected = selectedTemplate === key;
        return (
          <button
            key={key}
            onClick={() => onSelect(key)}
            style={{
              display: "block",
              width: "100%",
              textAlign: "left",
              marginBottom: 10,
              cursor: "pointer",
              border: "2px solid",
              borderColor: selected ? "#6366f1" : "#e5e7eb",
              borderRadius: 12,
              padding: 10,
              background: "#fff",
              position: "relative",
              transition: "border-color 0.15s",
            }}
          >
            <TemplateThumb id={key} />
            <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginTop: 8 }}>{t.name}</div>
            {selected && (
              <span style={{
                position: "absolute",
                top: 8,
                right: 8,
                width: 20,
                height: 20,
                borderRadius: "50%",
                background: "#6366f1",
                color: "#fff",
                fontSize: 11,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                ✓
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function NavbarEditor() {
  const [history, dispatch] = useReducer(historyReducer, undefined, () => {
    const draft = loadDraft();
    return initHistory(draft ?? createInitialState(TEMPLATES.mega.items));
  });
  const state = history.present;
  const { items, appearance, selectedId, selectedTemplate, view, sidePanel, interactionMode, device } = state;
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(() => loadDraft() ? Date.now() : null);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveDraft(state);
      setLastSavedAt(Date.now());
    }, 500);
    return () => clearTimeout(timer);
  }, [state]);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [showCodeSheet, setShowCodeSheet] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [hamburgerOpen, setHamburgerOpen] = useState(false);
  const selectedItem = selectSelectedItem(state);

  const handleSelectItem = (id: string | null) => {
    dispatch(actions.selectItem(id));
    if (isMobile && id) setMobileNavOpen(false);
  };

  const addItemAt = (index: number) => {
    const newItem: NavItem = { id: Date.now().toString(), label: "New", href: "/new", type: "link" };
    dispatch(actions.addItem(newItem, index));
  };

  const handleAddItem = (label: string) => {
    const newItem: NavItem = { id: Date.now().toString(), label, href: `/${label.toLowerCase().replace(/\s+/g, "-")}`, type: "link" };
    dispatch(actions.addItem(newItem));
  };

  useEffect(() => {
    if (selectedId) {
      document.getElementById(`nav-row-${selectedId}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) dispatch(historyActions.redo());
        else dispatch(historyActions.undo());
      } else if ((e.metaKey || e.ctrlKey) && e.key === "y") {
        e.preventDefault();
        dispatch(historyActions.redo());
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const updateItemFull = (updated: NavItem) => {
    dispatch(actions.updateItem(updated));
  };
  const changeItemType = (id: string, newType: string) => {
    dispatch(actions.changeItemType(id, newType));
  };
  const [tokens] = useState<DesignTokens>(EXAMPLE_TOKENS);
  const [mappings, setMappings] = useState<SemanticMappings>(DEFAULT_MAPPINGS);
  const [colorSettings, setColorSettings] = useState<Record<string, TokenValue>>({});

  const setAppearanceField = <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) =>
    dispatch(actions.setAppearanceField(key, value));

  const isMobile = useMediaQuery("(max-width: 860px)");
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const resizingSidebar = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startSidebarResize = (e: React.MouseEvent) => {
    e.preventDefault();
    resizingSidebar.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const onMove = (ev: MouseEvent) => {
      setSidebarWidth(Math.min(520, Math.max(200, ev.clientX)));
    };
    const onUp = () => {
      resizingSidebar.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const loadTemplate = (key: string) => {
    if (key === selectedTemplate) return;
    const currentItemsJson = JSON.stringify(stripIds(items));
    const templateItemsJson = JSON.stringify(stripIds(TEMPLATES[selectedTemplate].items));
    const appearanceChanged = JSON.stringify(appearance) !== JSON.stringify({ ...defaultAppearance });
    if ((currentItemsJson !== templateItemsJson || appearanceChanged) &&
        !window.confirm(`Switch to "${TEMPLATES[key].name}"? Your current changes will be replaced.`)) {
      return;
    }
    dispatch(actions.loadTemplate(key, TEMPLATES[key].items));
    setActiveMenu(null);
  };

  return (
    <div style={{
      fontFamily: "'Sora', 'DM Sans', system-ui, sans-serif",
      background: "#f4f4f8",
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
    }}>
      {/* Top Bar */}
      <div style={{
        background: "#1a1a2e",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        rowGap: 8,
        padding: isMobile ? "10px 16px" : "0 24px",
        minHeight: 52,
        borderBottom: "1px solid #2d2d4e",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {isMobile && (
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setHamburgerOpen(o => !o)}
                aria-label="Open menu"
                style={{ background: "#2d2d4e", border: "none", borderRadius: 6, color: "#fff", width: 32, height: 32, fontSize: 15, cursor: "pointer", lineHeight: 1 }}
              >
                ☰
              </button>
              {hamburgerOpen && (
                <div style={{ position: "absolute", top: 38, left: 0, background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 8px 30px rgba(0,0,0,0.15)", zIndex: 80, minWidth: 150, padding: 6 }}>
                  {[["edit", "⊕ Items"], ["settings", "⚙ Settings"]].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => { dispatch(actions.setSidePanel(id as "edit" | "settings")); setMobileNavOpen(true); setHamburgerOpen(false); }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        background: sidePanel === id ? "#f5f3ff" : "transparent",
                        border: "none",
                        borderRadius: 6,
                        padding: "8px 10px",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#1a1a2e",
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: "-0.3px" }}>
            nav<span style={{ color: "#818cf8" }}>cms</span>
          </span>
          {!isMobile && (
            <>
              <span style={{ color: "#4b5563", fontSize: 13 }}>/</span>
              <span style={{ color: "#a0a0c0", fontSize: 13 }}>Navbar Editor</span>
            </>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {lastSavedAt && (
            <span style={{ fontSize: 11, color: "#6b7280", marginRight: 4 }}>
              Saved {new Date(lastSavedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => downloadProject(state)}
            title="Export project as JSON"
            style={{
              background: "#2d2d4e",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            ⬇
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Import project from JSON"
            style={{
              background: "#2d2d4e",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            ⬆
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: "none" }}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const imported = await importProjectFile(file);
              if (imported) {
                dispatch(actions.hydrate(imported));
              } else {
                alert("Invalid project file. Expected a navcms JSON export with a matching version.");
              }
            }}
          />
          <button
            onClick={() => dispatch(historyActions.undo())}
            disabled={!canUndo(history)}
            title="Undo (Ctrl+Z)"
            style={{
              background: "#2d2d4e",
              color: canUndo(history) ? "#fff" : "#4b5563",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: canUndo(history) ? "pointer" : "default",
            }}
          >
            ↶
          </button>
          <button
            onClick={() => dispatch(historyActions.redo())}
            disabled={!canRedo(history)}
            title="Redo (Ctrl+Shift+Z)"
            style={{
              background: "#2d2d4e",
              color: canRedo(history) ? "#fff" : "#4b5563",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: canRedo(history) ? "pointer" : "default",
            }}
          >
            ↷
          </button>
          <button
            onClick={() => setShowCodeSheet(true)}
            style={{
              background: "#6366f1",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              padding: "6px 16px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              letterSpacing: "0.02em",
            }}
          >
            Export Code ↗
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div style={{ display: "flex", flex: 1, flexDirection: isMobile ? "column" : "row", overflow: isMobile ? "visible" : "hidden", position: "relative" }}>
        {/* Backdrop for the mobile nav drawer */}
        {isMobile && mobileNavOpen && (
          <div
            onClick={() => setMobileNavOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(15,15,30,0.4)", zIndex: 55 }}
          />
        )}

        {/* Left Sidebar — in-flow on desktop, overlay drawer on mobile */}
        <div style={{
          position: "relative",
          width: isMobile ? "100%" : sidebarWidth,
          maxHeight: isMobile ? "50vh" : "none",
          background: "#fff",
          borderRight: isMobile ? "none" : "1px solid #e5e7eb",
          borderBottom: isMobile ? "1px solid #e5e7eb" : "none",
          display: isMobile && !mobileNavOpen ? "none" : "flex",
          flexDirection: "column",
          flexShrink: 0,
          boxSizing: "border-box",
          ...(isMobile && mobileNavOpen ? {
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            width: "min(320px, 85vw)",
            maxHeight: "none",
            zIndex: 60,
            boxShadow: "8px 0 30px rgba(0,0,0,0.18)",
          } : {}),
        }}>
          {isMobile && mobileNavOpen && (
            <button
              onClick={() => setMobileNavOpen(false)}
              style={{
                alignSelf: "flex-end",
                margin: "10px 10px 0 0",
                background: "#f4f4f8",
                border: "none",
                borderRadius: 6,
                width: 28,
                height: 28,
                cursor: "pointer",
                color: "#6b7280",
                fontSize: 13,
                lineHeight: 1,
              }}
            >
              ✕
            </button>
          )}
          {/* Sidebar Tabs */}
          <div style={{
            display: "flex",
            borderBottom: "1px solid #e5e7eb",
          }}>
            {(["edit", "settings", "templates"] as const).map(panel => (
              <button
                key={panel}
                onClick={() => dispatch(actions.setSidePanel(panel))}
                style={{
                  flex: 1,
                  background: sidePanel === panel ? "#f5f3ff" : "transparent",
                  border: "none",
                  borderBottom: sidePanel === panel ? "2px solid #6366f1" : "2px solid transparent",
                  padding: "12px 0",
                  fontSize: 12,
                  fontWeight: 700,
                  color: sidePanel === panel ? "#6366f1" : "#9ca3af",
                  cursor: "pointer",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                {panel === "edit" ? "⊕ Items" : panel === "settings" ? "⚙ Settings" : "▦ Templates"}
              </button>
            ))}
          </div>

          <div style={{ padding: 16, flex: 1, overflowY: "auto" }}>
            {sidePanel === "edit" ? (
              <>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                  Nav Items
                </div>
                <EditPanel
                  items={items}
                  selectedId={selectedId}
                  onSelectItem={handleSelectItem}
                  onAddItem={handleAddItem}
                  onRemoveItem={(id) => dispatch(actions.deleteItem(id))}
                  onReorderItems={(dragId, targetId, position) => dispatch(actions.reorderItems(dragId, targetId, position))}
                />
              </>
            ) : sidePanel === "templates" ? (
              <TemplatesPanel selectedTemplate={selectedTemplate} onSelect={loadTemplate} />
            ) : (
              <DesignSettingsPanel
                appearance={appearance}
                onAppearanceField={setAppearanceField}
                onApplyTheme={(theme) => dispatch(actions.setAppearance({ ...appearance, ...theme }))}
                tokens={tokens}
                mappings={mappings}
                onMappingChange={(slot, value) => setMappings(prev => ({ ...prev, [slot]: value }))}
                colorSettings={colorSettings}
                onColorSettingChange={(label, value) => setColorSettings(prev => ({ ...prev, [label]: value }))}
              />
            )}
          </div>
        </div>

        {/* Sidebar resize handle */}
        {!isMobile && (
          <div
            onMouseDown={startSidebarResize}
            onMouseEnter={e => { if (!resizingSidebar.current) e.currentTarget.style.background = "#c7c2f5" }}
            onMouseLeave={e => { if (!resizingSidebar.current) e.currentTarget.style.background = "transparent" }}
            style={{
              width: 6,
              flexShrink: 0,
              cursor: "col-resize",
              background: "transparent",
              transition: "background 0.15s",
            }}
          />
        )}

        {/* Main Canvas */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* View Toggle */}
          <div style={{
            background: "#fff",
            borderBottom: "1px solid #e5e7eb",
            padding: isMobile ? "10px 12px" : "10px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{
                background: "#f4f4f8",
                borderRadius: 8,
                padding: 3,
                display: "flex",
                gap: 2,
              }}>
                {(["preview", "structure"] as const).map(v => (
                  <button
                    key={v}
                    onClick={() => { dispatch(actions.setView(v)); setActiveMenu(null); }}
                    style={{
                      background: view === v ? "#fff" : "transparent",
                      border: "none",
                      borderRadius: 6,
                      padding: "6px 16px",
                      fontSize: 13,
                      fontWeight: 600,
                      color: view === v ? "#1a1a2e" : "#9ca3af",
                      cursor: "pointer",
                      boxShadow: view === v ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                    }}
                  >
                    {v === "preview" ? "🖼 Layout Preview" : "🗂 Structure Map"}
                  </button>
                ))}
              </div>

              {/* Edit / Preview mode toggle */}
              <div style={{ background: "#f4f4f8", borderRadius: 8, padding: 3, display: "flex", gap: 2, marginLeft: 6 }}>
                {([["edit", "✏️"], ["preview", "👁"]] as const).map(([m, icon]) => (
                  <button
                    key={m}
                    onClick={() => {
                      dispatch(actions.setInteractionMode(m));
                      if (m === "edit") setActiveMenu(null);
                    }}
                    title={m === "edit" ? "Edit mode — click a nav item to edit it" : "Preview mode — click a nav item to open its menu"}
                    style={{
                      background: interactionMode === m ? "#fff" : "transparent",
                      border: "none",
                      borderRadius: 6,
                      padding: "6px 10px",
                      fontSize: 13,
                      cursor: "pointer",
                      boxShadow: interactionMode === m ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                    }}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              {(["desktop", "tablet", "mobile"] as const).map(d => (
                <button
                  key={d}
                  title={d}
                  onClick={() => dispatch(actions.setDevice(d))}
                  style={{
                    background: device === d ? "#f5f3ff" : "transparent",
                    border: "1px solid",
                    borderColor: device === d ? "#c4b5fd" : "#e5e7eb",
                    borderRadius: 6,
                    padding: "5px 10px",
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  {d === "desktop" ? "🖥" : d === "tablet" ? "📱" : "📲"}
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Area */}
          <div
            style={{ flex: 1, overflowY: "auto", padding: view === "preview" ? 0 : 24 }}
            onClick={() => { setActiveMenu(null); dispatch(actions.selectItem(null)); }}
          >
            {view === "preview" ? (
              <div onClick={e => e.stopPropagation()}>
                <div style={{
                  maxWidth: device === "tablet" ? 768 : device === "mobile" ? 390 : "none",
                  margin: device === "desktop" ? "0" : "0 auto",
                  ...(device !== "desktop" ? { border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" } : {}),
                }}>
                <NavbarPreview items={items} activeMenu={activeMenu} setActiveMenu={setActiveMenu} appearance={appearance} selectedId={selectedId} onSelectItem={handleSelectItem} onAddItemAt={addItemAt} interactionMode={interactionMode} device={device} tokens={tokens} mappings={mappings} />
                </div>
                <div style={{
                  padding: isMobile ? "24px 16px" : "48px 60px",
                  color: "#d1d5db",
                  fontSize: 13,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  minHeight: 300,
                }}>
                  <div style={{
                    width: 60,
                    height: 60,
                    borderRadius: 14,
                    background: "#f4f4f8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 24,
                  }}>🧩</div>
                  <div style={{ fontWeight: 600, color: "#9ca3af" }}>Page content area</div>
                  <div style={{ color: "#d1d5db", fontSize: 12 }}>Click nav items above to preview menus</div>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
                    Navigation Architecture
                  </div>
                  <div style={{ fontSize: 13, color: "#6b7280" }}>
                    {items.length} top-level items · {TEMPLATES[selectedTemplate].name}
                  </div>
                </div>

                <div style={{
                  background: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  padding: 16,
                  boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
                }}>
                  {items.map(item => (
                    <StructureNode key={item.id} item={item} depth={0} />
                  ))}
                </div>

                {/* Legend */}
                <div style={{
                  marginTop: 20,
                  display: "flex",
                  gap: 16,
                  flexWrap: "wrap",
                }}>
                  {[
                    { color: "#6b7280", label: "Simple Link" },
                    { color: "#8b5cf6", label: "Dropdown" },
                    { color: "#6366f1", label: "Mega Menu" },
                    { color: "#f59e0b", label: "CTA Button" },
                  ].map(item => (
                    <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#6b7280" }}>
                      <div style={{ width: 10, height: 10, borderRadius: 3, background: item.color }} />
                      {item.label}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right inspector — selected element properties */}
        {selectedItem && (
          <div
            style={{
              ...(isMobile
                ? { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, width: "100%", zIndex: 70, display: "flex", flexDirection: "column", overflow: "hidden" }
                : { width: 300, flexShrink: 0, borderLeft: "1px solid #e5e7eb", boxShadow: "-4px 0 20px rgba(0,0,0,0.04)" }),
              background: "#fff",
              overflowY: "auto",
            }}
          >
            <InspectorPanel
              item={selectedItem}
              onUpdate={updateItemFull}
              onChangeType={changeItemType}
              onDelete={(id) => dispatch(actions.deleteItem(id))}
              onClose={() => dispatch(actions.selectItem(null))}
            />
          </div>
        )}
      </div>

      <CodePreviewSheet
        open={showCodeSheet}
        onOpenChange={setShowCodeSheet}
        code={generateNavCode(items, appearance, mappings)}
        items={stripIds(items)}
      />
    </div>
  );
}