import { useState } from "react";
import { Type, Plus, X } from "lucide-react";
import type { DesignTokens } from "@/lib/design-tokens";
import { EmptyState } from "./empty-state";
import { inputStyle } from "./settings-config";

function pxHint(value: string): string {
  const rem = value.trim().match(/^([\d.]+)rem$/);
  if (rem) return `${Math.round(parseFloat(rem[1]) * 16)}px`;
  return value.trim();
}

export function TypeScaleEditor({ tokens, onSetTokens }: { tokens: DesignTokens; onSetTokens: (t: DesignTokens) => void }) {
  const entries = Object.entries(tokens.fontSize);
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("1rem");

  const update = (key: string, value: string) =>
    onSetTokens({ ...tokens, fontSize: { ...tokens.fontSize, [key]: value } });

  const remove = (key: string) => {
    const next = { ...tokens.fontSize };
    delete next[key];
    onSetTokens({ ...tokens, fontSize: next });
  };

  const add = () => {
    const name = newName.trim().replace(/^text-/, "").replace(/\s+/g, "-").toLowerCase();
    if (!name || !newValue.trim()) return;
    if (tokens.fontSize[name] !== undefined) return;
    onSetTokens({ ...tokens, fontSize: { ...tokens.fontSize, [name]: newValue.trim() } });
    setNewName("");
    setNewValue("1rem");
  };

  return (
    <div style={{ marginTop: 18, borderTop: "1px solid #f3f4f6", paddingTop: 14 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 2 }}>Type scale</div>
      <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 12, lineHeight: 1.5 }}>
        Define reusable font sizes across your navigation. Values come from your Tailwind CSS v4 import (<code style={{ fontFamily: "monospace" }}>--text-*</code>).
      </div>

      {entries.length === 0 && (
        <EmptyState
          icon={Type}
          title="No font sizes yet"
          description="Import a Tailwind CSS v4 theme to populate the scale, or add a size below."
        />
      )}

      {entries.map(([key, value]) => (
        <div key={key} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <span
            aria-hidden="true"
            style={{
              fontSize: value,
              lineHeight: 1.1,
              color: "#1a1a2e",
              fontWeight: 600,
              minWidth: 76,
              maxWidth: 110,
              overflow: "hidden",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            Aa Bb Cc
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#374151", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis" }}>text-{key}</span>
            <span style={{ display: "block", fontSize: 10, color: "#9ca3af" }}>{pxHint(value)}</span>
          </span>
          <input
            value={value}
            onChange={e => update(key, e.target.value)}
            aria-label={`Size ${key}`}
            style={{ ...inputStyle, width: 92, flexShrink: 0, fontFamily: "monospace", fontSize: 12 }}
          />
          <button
            onClick={() => remove(key)}
            aria-label={`Remove text-${key}`}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#fca5a5", display: "flex", alignItems: "center", padding: 0, flexShrink: 0 }}
          >
            <X size={13} />
          </button>
        </div>
      ))}

      <div style={{ display: "flex", gap: 6, marginTop: entries.length ? 10 : 0, alignItems: "center" }}>
        <input
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && add()}
          placeholder="name (e.g. 2xl)"
          aria-label="New size name"
          style={{ ...inputStyle, flex: 1, minWidth: 0, fontSize: 12 }}
        />
        <input
          value={newValue}
          onChange={e => setNewValue(e.target.value)}
          onKeyDown={e => e.key === "Enter" && add()}
          placeholder="1.5rem"
          aria-label="New size value"
          style={{ ...inputStyle, width: 84, flexShrink: 0, fontFamily: "monospace", fontSize: 12 }}
        />
        <button
          onClick={add}
          disabled={!newName.trim() || !newValue.trim()}
          aria-label="Add size"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            background: newName.trim() && newValue.trim() ? "#6366f1" : "#e5e7eb",
            color: "#fff",
            border: "none",
            borderRadius: 7,
            padding: "7px 10px",
            fontSize: 12,
            fontWeight: 600,
            cursor: newName.trim() && newValue.trim() ? "pointer" : "default",
            flexShrink: 0,
          }}
        >
          <Plus size={12} /> Add
        </button>
      </div>
    </div>
  );
}
