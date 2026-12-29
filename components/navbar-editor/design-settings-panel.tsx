import { useState } from "react";
import type { AppearanceSettings } from "./types";
import type { DesignTokens, SemanticMappings, SemanticSlot, TokenValue } from "@/lib/design-tokens";
import { resolveTokenValue, SEMANTIC_SLOTS } from "@/lib/design-tokens";
import { THEME_PRESETS, DESIGN_CATEGORIES, CATEGORY_META, GROUP_ORDER, inputStyle, type SettingField } from "./settings-config";
import { LayoutSelector } from "./layout-selector";
import { SpacingBox } from "./spacing-box";
import { TokenField } from "./token-field";

export function DesignSettingsPanel({ appearance, onAppearanceField, onApplyTheme, tokens, mappings, onMappingChange, colorSettings, onColorSettingChange }: {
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
