import { useRef, useState } from "react";
import { Sun, Moon, Link2, X, Check, ChevronLeft, ChevronRight, RotateCcw, Upload } from "lucide-react";
import type { AppearanceSettings } from "./types";
import type { DesignTokens, SemanticMappings, SemanticSlot, TokenValue, ThemeFormat } from "@/lib/design-tokens";
import { resolveTokenValue, resolveToken, SEMANTIC_SLOTS, parseTheme } from "@/lib/design-tokens";
import { THEME_PRESETS, DESIGN_CATEGORIES, CATEGORY_META, GROUP_ORDER, inputStyle, type SettingField } from "./settings-config";
import { LayoutSelector } from "./layout-selector";
import { SpacingBox } from "./spacing-box";
import { TokenField } from "./token-field";
import { TypeScaleEditor } from "./type-scale-editor";
import { Tooltip } from "./tooltip";
import { useToast } from "./toast";
import { defaultAppearance } from "./store";
import { saveTheme, listThemes, deleteTheme } from "@/lib/theme-store";
import { useMediaQuery } from "./use-media-query";

function CategoryIcon({ id, size = 14, color = "#6b7280" }: { id: string; size?: number; color?: string }) {
  const Icon = CATEGORY_META[id].icon;
  return <Icon size={size} color={color} style={{ flexShrink: 0 }} />;
};

export function DesignSettingsPanel({ appearance, onAppearanceField, onApplyTheme, tokens, mappings, onMappingChange, onSetTokens, themeMode, onThemeModeChange, customFonts, onAddFont, onRemoveFont, colorSettings, onColorSettingChange }: {
  appearance: AppearanceSettings;
  onAppearanceField: <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => void;
  onApplyTheme: (theme: Partial<AppearanceSettings>) => void;
  tokens: DesignTokens;
  mappings: SemanticMappings;
  onMappingChange: (slot: SemanticSlot, value: TokenValue) => void;
  onSetTokens: (tokens: DesignTokens) => void;
  themeMode: "light" | "dark";
  onThemeModeChange: (mode: "light" | "dark") => void;
  customFonts: { name: string; stylesheetUrl?: string; weights?: string[] }[];
  onAddFont: (font: { name: string; stylesheetUrl?: string; weights?: string[] }) => void;
  onRemoveFont: (name: string) => void;
  colorSettings: Record<string, TokenValue>;
  onColorSettingChange: (label: string, value: TokenValue) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [preset, setPreset] = useState("Modern SaaS");
  const [importFormat, setImportFormat] = useState<ThemeFormat>("tailwind-v4");
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [savedThemes, setSavedThemes] = useState(() => listThemes());
  const [themeName, setThemeName] = useState("");
  const [newFontName, setNewFontName] = useState("");
  const [newFontUrl, setNewFontUrl] = useState("");
  const toast = useToast();
  const themeFileRef = useRef<HTMLInputElement>(null);
  const isMobile = useMediaQuery("(max-width: 860px)");

  const handleImport = async () => {
    setImportError(null);
    try {
      const parsed = await parseTheme({ format: importFormat, content: importText });
      onSetTokens(parsed);
      toast(`Imported ${Object.keys(parsed.colors).length} colour tokens`, "success");
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Failed to parse theme");
    }
  };

  const handleFileUpload = async (file: File) => {
    setImportError(null);
    const text = await file.text();
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const detected: ThemeFormat = ext === "json" ? "tokens-json" : ["js", "ts", "mjs", "cjs"].includes(ext) ? "tailwind-v3" : "tailwind-v4";
    setImportFormat(detected);
    setImportText(text);
    try {
      const parsed = await parseTheme({ format: detected, content: text });
      onSetTokens(parsed);
      toast(`Imported ${Object.keys(parsed.colors).length} colour tokens from ${file.name}`, "success");
    } catch (e) {
      setImportError(e instanceof Error ? e.message : `Failed to parse ${file.name}`);
    }
  };

  const updateColorToken = (name: string, value: string) => {
    onSetTokens({ ...tokens, colors: { ...tokens.colors, [name]: value } });
  };
  const safeHex = (v: string) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : "#000000");
  const allIds = ["themes", ...DESIGN_CATEGORIES.map(c => c.id), "accessibility", "customcss"];
  const sections = GROUP_ORDER.map(group => ({ group, items: allIds.filter(id => CATEGORY_META[id].group === group) }));
  const active = DESIGN_CATEGORIES.find(c => c.id === openId);

  const renderField = (field: SettingField) => {
    const raw = appearance[field.appearanceKey];
    const strVal = String(raw);
    const setVal = (v: string | number | boolean) => onAppearanceField(field.appearanceKey, v as never);
    const isModified = raw !== defaultAppearance[field.appearanceKey];

    return (
      <div key={field.label} style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block" }}>
            {field.label}
          </label>
          {isModified && (
            <Tooltip label="Reset to default">
              <button
                onClick={() => onAppearanceField(field.appearanceKey, defaultAppearance[field.appearanceKey] as never)}
                aria-label={`Reset ${field.label} to default`}
                style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", color: "#9ca3af" }}
              >
                <RotateCcw size={11} />
              </button>
            </Tooltip>
          )}
        </div>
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
      <div
        role="group"
        aria-label="Theme presets"
        style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginBottom: 20 }}
      >
        {THEME_PRESETS.map(p => (
          <button
            key={p.name}
            onClick={() => { setPreset(p.name); onApplyTheme(p.theme); }}
            style={{
              aspectRatio: "1",
              display: "flex",
              flexDirection: "column",
              minWidth: 0,
              overflow: "hidden",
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
              flex: 1,
              minHeight: 0,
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
            <div style={{ flexShrink: 0, fontSize: 11, fontWeight: 700, color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
          </button>
        ))}
        {savedThemes.map(t => {
          const colors = Object.values(t.tokens.light.colors);
          const accent = t.tokens.light.colors.primary ?? colors[0] ?? "#6366f1";
          const background = t.tokens.light.colors.background ?? "#f4f4f8";
          const foreground = t.tokens.light.colors.foreground ?? "#374151";
          const swatches = colors.length > 0 ? colors.slice(0, 3) : [accent, "#c7d2fe", "#e5e7eb"];
          return (
            <div key={t.name} style={{ position: "relative", minWidth: 0 }}>
              <button
                onClick={() => { setPreset(t.name); onSetTokens(t.tokens.light); toast(`Theme “${t.name}” loaded`, "success"); }}
                aria-label={`Load custom theme ${t.name}`}
                style={{
                  aspectRatio: "1",
                  display: "flex",
                  flexDirection: "column",
                  width: "100%",
                  minWidth: 0,
                  overflow: "hidden",
                  textAlign: "left",
                  cursor: "pointer",
                  border: "2px solid",
                  borderColor: preset === t.name ? accent : "#e5e7eb",
                  borderRadius: 10,
                  padding: 8,
                  background: "#fff",
                }}
              >
                <div style={{ flex: 1, minHeight: 0, borderRadius: 6, background, border: "1px solid #e5e7eb", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8, padding: "24px 8px 8px", marginBottom: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 800, color: foreground, textTransform: "uppercase", letterSpacing: "0.08em" }}>Custom</span>
                  <div style={{ display: "flex", gap: 4 }}>
                    {swatches.map((color, index) => (
                      <span key={`${color}-${index}`} style={{ width: 18, height: 18, borderRadius: 5, background: color, border: "1px solid rgba(0,0,0,0.08)" }} />
                    ))}
                  </div>
                </div>
                <div style={{ flexShrink: 0, fontSize: 11, fontWeight: 700, color: "#374151", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {t.name} <span style={{ color: "#9ca3af", fontWeight: 400 }}>v{t.version}</span>
                </div>
              </button>
              <button
                onClick={() => { deleteTheme(t.name); setSavedThemes(listThemes()); toast(`Theme “${t.name}” deleted`, "info"); }}
                aria-label={`Delete theme ${t.name}`}
                style={{ position: "absolute", top: 12, right: 12, width: 26, height: 26, background: "#ffffffe8", border: "1px solid #e5e7eb", borderRadius: 6, color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}
              >
                <X size={12} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Import design system */}
      <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 2 }}>Import design system</div>
      <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 10 }}>Use your existing website&apos;s design tokens.</div>
      {([
        ["tailwind-v4", "Tailwind CSS v4 — @theme CSS"],
        ["tailwind-v3", "Tailwind CSS v3 — JS/TS config"],
        ["css-vars", "CSS custom properties"],
        ["tokens-json", "Design tokens JSON (DTCG)"],
      ] as const).map(([id, label]) => (
        <label
          key={id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "4px 0",
            fontSize: 13,
            fontWeight: 500,
            color: "#1a1a2e",
            cursor: "pointer",
          }}
        >
          <input
            type="radio"
            name="import-format"
            checked={importFormat === id}
            onChange={() => setImportFormat(id)}
            style={{ accentColor: "#6366f1", cursor: "pointer" }}
          />
          {label}
        </label>
      ))}

      <input
        ref={themeFileRef}
        type="file"
        accept=".css,.json,.js,.ts,.mjs,.cjs,text/plain"
        style={{ display: "none" }}
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) handleFileUpload(file);
        }}
      />
      <button
        onClick={() => themeFileRef.current?.click()}
        style={{
          width: "100%",
          marginTop: 10,
          padding: "14px 12px",
          border: "1px dashed #c7c2f5",
          borderRadius: 10,
          background: "#fafaff",
          cursor: "pointer",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          color: "#6366f1",
        }}
      >
        <Upload size={16} />
        <span style={{ fontSize: 12, fontWeight: 700, color: "#1a1a2e" }}>Import theme file</span>
        <span style={{ fontSize: 11, color: "#9ca3af" }}>app.css, globals.css, theme.css, tokens.json</span>
      </button>

      <div style={{ fontSize: 12, color: "#9ca3af", margin: "12px 0 6px" }}>…or paste your configuration</div>
      <textarea
        value={importText}
        onChange={e => setImportText(e.target.value)}
        placeholder={importFormat === "tailwind-v4" ? "@theme {\n  --color-brand: #6366f1;\n}" : importFormat === "tailwind-v3" ? "module.exports = { theme: { extend: { colors: { brand: '#6366f1' } } } }" : importFormat === "tokens-json" ? '{ "color": { "brand": { "value": "#6366f1" } } }' : ":root {\n  --brand: #6366f1;\n}"}
        rows={5}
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
      <button
        onClick={handleImport}
        disabled={!importText.trim()}
        style={{
          marginTop: 8,
          width: "100%",
          padding: "8px 12px",
          background: importText.trim() ? "#6366f1" : "#e5e7eb",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          fontSize: 13,
          fontWeight: 600,
          cursor: importText.trim() ? "pointer" : "default",
        }}
      >
        Import tokens
      </button>
      {importError && (
        <div style={{ marginTop: 6, fontSize: 12, color: "#ef4444" }}>{importError}</div>
      )}
      {Object.keys(tokens.colors).length > 0 && !importError && (
        <div style={{ marginTop: 6, fontSize: 12, color: "#16a34a", display: "flex", alignItems: "center", gap: 4 }}>
          <Check size={12} /> {Object.keys(tokens.colors).length} colour tokens loaded
        </div>
      )}

      {/* Theme mode toggle */}
      <div style={{ marginTop: 16, borderTop: "1px solid #f3f4f6", paddingTop: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 8 }}>Colour mode</div>
        <div style={{ display: "flex", gap: 8 }}>
          {(["light", "dark"] as const).map(m => (
            <button
              key={m}
              onClick={() => onThemeModeChange(m)}
              style={{
                flex: 1,
                padding: "8px 12px",
                border: "2px solid",
                borderColor: themeMode === m ? "#6366f1" : "#e5e7eb",
                borderRadius: 8,
                background: themeMode === m ? "#f5f3ff" : "#fff",
                fontSize: 13,
                fontWeight: 600,
                color: "#1a1a2e",
                cursor: "pointer",
                textTransform: "capitalize",
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, justifyContent: "center" }}>
                {m === "light" ? <Sun size={13} /> : <Moon size={13} />}
                {m === "light" ? "Light" : "Dark"}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Custom fonts */}
      <div style={{ marginTop: 16, borderTop: "1px solid #f3f4f6", paddingTop: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 8 }}>Custom fonts</div>
        {customFonts.map(f => (
          <div key={f.name} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, fontSize: 12, color: "#374151" }}>
            <span style={{ flex: 1, fontWeight: 600 }}>{f.name}</span>
            {f.stylesheetUrl && <Link2 size={11} color="#9ca3af" />}
            <button onClick={() => onRemoveFont(f.name)} aria-label={`Remove font ${f.name}`} style={{ background: "none", border: "none", color: "#fca5a5", cursor: "pointer", display: "flex", alignItems: "center", padding: 0 }}><X size={13} /></button>
          </div>
        ))}
        <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
          <input value={newFontName} onChange={e => setNewFontName(e.target.value)} placeholder="Font name" style={{ ...inputStyle, flex: 1 }} />
          <input value={newFontUrl} onChange={e => setNewFontUrl(e.target.value)} placeholder="Stylesheet URL (optional)" style={{ ...inputStyle, flex: 1 }} />
          <button
            onClick={() => { if (newFontName.trim()) { onAddFont({ name: newFontName.trim(), stylesheetUrl: newFontUrl.trim() || undefined }); setNewFontName(""); setNewFontUrl(""); } }}
            style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 7, padding: "0 12px", cursor: "pointer", fontWeight: 600 }}
          >+</button>
        </div>
      </div>

      {/* Save / reuse theme */}
      <div style={{ marginTop: 16, borderTop: "1px solid #f3f4f6", paddingTop: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 8 }}>Save theme</div>
        <div style={{ display: "flex", gap: 6 }}>
          <input value={themeName} onChange={e => setThemeName(e.target.value)} placeholder="Theme name (e.g. Acme Corp)" style={{ ...inputStyle, flex: 1 }} />
          <button
            onClick={() => {
              const name = themeName.trim();
              if (!name) return;
              saveTheme({
                name,
                version: 1,
                createdAt: Date.now(),
                tokens: { light: tokens, dark: tokens },
                fonts: customFonts,
                mappings,
              });
              setSavedThemes(listThemes());
              setPreset(name);
              toast(`Theme “${name}” saved`, "success");
              setThemeName("");
            }}
            style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 7, padding: "0 14px", cursor: "pointer", fontWeight: 600, fontSize: 13 }}
          >
            Save
          </button>
        </div>
      </div>

      {/* Map design tokens */}
      <div style={{ marginTop: 20, borderTop: "1px solid #f3f4f6", paddingTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e" }}>Map design tokens</span>
          <span style={{ fontSize: 10, fontWeight: 700, color: "#16a34a", background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "2px 8px", borderRadius: 20 }}>
            Example import
          </span>
        </div>

        <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 6 }}>Imported colour palette — click a swatch to edit it</div>
        <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          {Object.entries(tokens.colors).map(([name, hex]) => (
            <div key={name} style={{ width: 56 }}>
              <label
                title={`Edit ${name}`}
                style={{ display: "block", position: "relative", height: 34, borderRadius: 8, background: hex, border: "1px solid #e5e7eb", cursor: "pointer", overflow: "hidden" }}
              >
                <input
                  type="color"
                  value={safeHex(hex)}
                  onChange={e => updateColorToken(name, e.target.value)}
                  aria-label={`Edit colour ${name}`}
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer", border: "none", padding: 0 }}
                />
              </label>
              <div style={{ fontSize: 10, fontWeight: 600, color: "#374151", marginTop: 4 }}>{name}</div>
              <div style={{ fontSize: 9, color: "#9ca3af", fontFamily: "monospace" }}>{hex}</div>
            </div>
          ))}
        </div>

        {(() => {
          const groups = [...new Set(SEMANTIC_SLOTS.map(s => s.group))];
          return groups.map(group => (
            <div key={group} style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#9ca3af", marginBottom: 6 }}>{group}</div>
              {SEMANTIC_SLOTS.filter(s => s.group === group).map(({ slot, label }) => {
                const mv = mappings[slot];
                const resolved = resolveToken(slot, mv, tokens);
                const tokenOptions = slot === "fontFamily" ? Object.keys(tokens.fontFamily)
                  : slot === "fontSize" ? Object.keys(tokens.fontSize)
                  : slot === "fontWeight" ? Object.keys(tokens.fontWeight)
                  : slot === "borderRadius" ? Object.keys(tokens.borderRadius)
                  : slot === "menuShadow" ? Object.keys(tokens.shadows)
                  : Object.keys(tokens.colors);
                return (
                  <div key={slot} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <span style={{
                      width: 18, height: 18, borderRadius: 5, flexShrink: 0,
                      background: resolved && slot !== "fontFamily" && slot !== "fontSize" && slot !== "fontWeight" ? resolved : "#e5e7eb",
                      border: "1px solid #e5e7eb",
                      fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center",
                    }}>{slot === "fontFamily" || slot === "fontSize" || slot === "fontWeight" ? "Aa" : ""}</span>
                    <span style={{ flex: 1, fontSize: 12, fontWeight: 600, color: "#374151" }}>{label}</span>
                    <select
                      value={mv.kind === "token" ? mv.token : mv.kind === "custom" ? "__custom__" : ""}
                      onChange={e => {
                        if (e.target.value === "") onMappingChange(slot, { kind: "inherit" });
                        else if (e.target.value === "__custom__") onMappingChange(slot, { kind: "custom", value: resolved ?? "#6366f1" });
                        else onMappingChange(slot, { kind: "token", token: e.target.value });
                      }}
                      style={{ ...inputStyle, width: 140 }}
                    >
                      <option value="">Inherit theme</option>
                      {tokenOptions.map(c => <option key={c} value={c}>{c}</option>)}
                      <option value="__custom__">Custom…</option>
                    </select>
                    {mv.kind === "custom" && (
                      <input type="color" value={mv.value} onChange={e => onMappingChange(slot, { kind: "custom", value: e.target.value })} style={{ width: 28, height: 24, borderRadius: 4, border: "1px solid #e5e7eb", cursor: "pointer" }} />
                    )}
                    {mv.kind !== "inherit" && (
                      <Tooltip label="Reset to inherited">
                        <button
                          onClick={() => onMappingChange(slot, { kind: "inherit" })}
                          aria-label={`Reset ${label} mapping to inherited`}
                          style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", color: "#9ca3af", flexShrink: 0 }}
                        >
                          <RotateCcw size={11} />
                        </button>
                      </Tooltip>
                    )}
                  </div>
                );
              })}
            </div>
          ));
        })()}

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
      {openId === "typography" && <TypeScaleEditor tokens={tokens} onSetTokens={onSetTokens} />}
    </>
  ) : openId === "accessibility" ? (
    <>
      {([
        ["reducedMotion", "Respect reduced motion", "Disables animations for users who prefer less motion"],
        ["focusRing", "Visible focus ring", "Shows a clear outline on keyboard-focused items"],
        ["ariaLabels", "ARIA labels", "Adds aria-label, aria-expanded and role attributes"],
        ["skipLink", "Skip to content link", "Adds a skip-link as the first focusable element"],
      ] as const).map(([key, label, desc]) => (
        <div key={key} style={{ marginBottom: 14 }}>
          <button
            onClick={() => onAppearanceField("a11y", { ...appearance.a11y, [key]: !appearance.a11y[key as keyof typeof appearance.a11y] })}
            style={{ ...inputStyle, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", fontWeight: 600, color: appearance.a11y[key as keyof typeof appearance.a11y] ? "#6366f1" : "#374151", textAlign: "left" }}
          >
            <span>
              {label}
              <span style={{ display: "block", fontSize: 11, fontWeight: 400, color: "#9ca3af", marginTop: 2 }}>{desc}</span>
            </span>
            <span style={{ width: 32, height: 18, borderRadius: 10, background: appearance.a11y[key as keyof typeof appearance.a11y] ? "#6366f1" : "#d1d5db", position: "relative", display: "inline-block", flexShrink: 0, transition: "background 0.15s" }}>
              <span style={{ position: "absolute", top: 2, left: appearance.a11y[key as keyof typeof appearance.a11y] ? 16 : 2, width: 14, height: 14, borderRadius: "50%", background: "#fff", transition: "left 0.15s" }} />
            </span>
          </button>
        </div>
      ))}
      <div style={{ marginBottom: 14 }}>
        <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 5 }}>Focus ring colour</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="color" value={appearance.a11y.focusRingColor} onChange={e => onAppearanceField("a11y", { ...appearance.a11y, focusRingColor: e.target.value })} style={{ width: 36, height: 30, borderRadius: 6, border: "1px solid #e5e7eb", cursor: "pointer" }} />
          <span style={{ fontSize: 12, color: "#6b7280", fontFamily: "monospace" }}>{appearance.a11y.focusRingColor}</span>
        </div>
      </div>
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
            padding: isMobile ? "8px 12px" : "12px 16px",
            borderBottom: "1px solid #f3f4f6",
          }}>
            <button
              onClick={() => setOpenId(null)}
              aria-label="Back"
              style={{
                width: isMobile ? 44 : 32,
                height: isMobile ? 44 : 32,
                borderRadius: isMobile ? 10 : 8,
                background: "#f4f4f8",
                border: "none",
                cursor: "pointer",
                color: "#374151",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ChevronLeft size={isMobile ? 18 : 15} />
            </button>
            <span style={{ fontSize: isMobile ? 14 : 13, fontWeight: 700, color: "#1a1a2e", display: "flex", alignItems: "center", gap: 6 }}>
              <CategoryIcon id={openId} color="#6366f1" /> {CATEGORY_META[openId].label}
            </span>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
            {openContent}
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <div style={{ fontSize: isMobile ? 12 : 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>
          Design Settings
        </div>
        <Tooltip label="Reset all appearance settings to defaults">
          <button
            onClick={() => {
              if (window.confirm("Reset all appearance settings to their defaults?")) {
                onApplyTheme(defaultAppearance);
                toast("Appearance reset to defaults", "success");
              }
            }}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4, minHeight: isMobile ? 44 : undefined, background: "none", border: "1px solid #e5e7eb", borderRadius: isMobile ? 8 : 6, padding: isMobile ? "8px 10px" : "3px 8px", fontSize: isMobile ? 12 : 11, fontWeight: 600, color: "#6b7280", cursor: "pointer" }}
          >
            <RotateCcw size={isMobile ? 14 : 11} /> Reset all
          </button>
        </Tooltip>
      </div>

      {sections.map(section => (
        <div key={section.group} style={{ marginBottom: isMobile ? 18 : 14 }}>
          <div style={{
            fontSize: isMobile ? 11 : 10,
            fontWeight: 700,
            color: "#9ca3af",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            marginBottom: isMobile ? 6 : 4,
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
                  gap: isMobile ? 10 : 8,
                  width: "100%",
                  minHeight: isMobile ? 44 : undefined,
                  padding: isMobile ? "9px 10px" : "7px 10px",
                  borderRadius: isMobile ? 9 : 7,
                  cursor: "pointer",
                  border: "none",
                  background: "transparent",
                  color: "#374151",
                  fontSize: isMobile ? 14 : 13,
                  fontWeight: 600,
                  textAlign: "left",
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#f9fafb" }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent" }}
              >
                <CategoryIcon id={id} size={isMobile ? 16 : 14} />
                <span style={{ flex: 1 }}>{CATEGORY_META[id].label}</span>
                <ChevronRight size={isMobile ? 16 : 13} color="#c4b5fd" style={{ flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
