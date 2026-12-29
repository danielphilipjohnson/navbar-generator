import type { AppearanceSettings } from "./types";

export function SpacingBox({ appearance, onAppearanceField }: {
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
