import { Link2, RotateCcw } from "lucide-react";
import type { DesignTokens, TokenValue } from "@/lib/design-tokens";
import { inputStyle } from "./settings-config";
import { Tooltip } from "./tooltip";

const MODES: { id: TokenValue["kind"]; label: string }[] = [
  { id: "inherit", label: "Inherit" },
  { id: "token", label: "Design token" },
  { id: "custom", label: "Custom value" },
];

export function TokenField({ label, value, tokens, onChange }: {
  label: string;
  value: TokenValue;
  tokens: DesignTokens;
  onChange: (v: TokenValue) => void;
}) {
  const mode = value.kind;
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
        <label style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>
          {label}
        </label>
        {mode !== "inherit" && (
          <Tooltip label="Reset to inherited">
            <button
              onClick={() => onChange({ kind: "inherit" })}
              aria-label={`Reset ${label} to inherited`}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", color: "#9ca3af" }}
            >
              <RotateCcw size={11} />
            </button>
          </Tooltip>
        )}
      </div>
      <div style={{ display: "inline-flex", background: "#f4f4f8", borderRadius: 7, padding: 2, marginBottom: 8 }}>
        {MODES.map(m => (
          <button
            key={m.id}
            onClick={() => {
              if (m.id === "inherit") onChange({ kind: "inherit" });
              else if (m.id === "token") onChange({ kind: "token", token: value.kind === "token" ? value.token : (Object.keys(tokens.colors)[0] ?? "") });
              else onChange({ kind: "custom", value: value.kind === "custom" ? value.value : "#6366f1" });
            }}
            style={{
              border: "none",
              borderRadius: 5,
              padding: "4px 10px",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
              background: mode === m.id ? "#fff" : "transparent",
              color: mode === m.id ? "#1a1a2e" : "#9ca3af",
              boxShadow: mode === m.id ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      {mode === "inherit" ? (
        <div style={{ fontSize: 11, color: "#9ca3af" }}>
          Inherits from the active theme.
        </div>
      ) : mode === "token" ? (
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
            <span title="Linked to your imported design system" style={{ color: "#9ca3af", display: "flex" }}><Link2 size={12} /></span>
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
