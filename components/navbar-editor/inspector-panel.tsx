import { X, Target, PanelRightClose } from "lucide-react";
import type { InspectorPanelProps, NavItem, SubSelection } from "./types";
import { DropdownEditor } from "./dropdown-editor";
import { MegaMenuEditor } from "./mega-menu-editor";
import { Breadcrumbs } from "./breadcrumbs";
import { Tooltip } from "./tooltip";
import { inputStyle } from "./settings-config";
import { typeColor } from "./edit-panel";

export function InspectorPanel({ item, sub, crumbs, onUpdate, onChangeType, onDelete, onClose, onSelect, onToggleCollapse, appearance, onAppearanceField }: InspectorPanelProps) {
  const handleSelectSub = (s: SubSelection | null) => onSelect(item.id, s);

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
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {onToggleCollapse && (
            <Tooltip label="Collapse inspector">
              <button
                onClick={onToggleCollapse}
                aria-label="Collapse inspector"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: "#f4f4f8",
                  border: "none",
                  cursor: "pointer",
                  color: "#374151",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PanelRightClose size={15} />
              </button>
            </Tooltip>
          )}
          <Tooltip label="Close inspector">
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
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={15} />
            </button>
          </Tooltip>
        </div>
      </div>

      <Breadcrumbs crumbs={crumbs} onNavigate={(id, s) => onSelect(id, s)} />

      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#1a1a2e", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
        {item.isCta && <Target size={14} color="#6366f1" style={{ flexShrink: 0 }} />}
        {item.label}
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
          <DropdownEditor item={item} onUpdate={onUpdate} selectedSub={sub} onSelectSub={handleSelectSub} />
        </div>
      )}
      {item.type === "mega" && (
        <div style={{ borderTop: "1px solid #f3f4f6", paddingTop: 4 }}>
          <MegaMenuEditor item={item} onUpdate={onUpdate} selectedSub={sub} onSelectSub={handleSelectSub} appearance={appearance} onAppearanceField={onAppearanceField} />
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
