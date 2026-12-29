import type { AppearanceSettings, NavbarLayout } from "./types";

export const LAYOUT_OPTIONS: { id: NavbarLayout; name: string }[] = [
  { id: "logo-left-links-right", name: "Logo left · Links right" },
  { id: "logo-left-links-centre", name: "Logo left · Links centre" },
  { id: "logo-centre-split", name: "Logo centre · Split links" },
  { id: "logo-left-links-left", name: "Logo left · Links left" },
  { id: "floating", name: "Floating card" },
  { id: "stacked", name: "Stacked (logo above links)" },
];

export function LayoutThumb({ id }: { id: NavbarLayout }) {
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
      {id === "floating" && <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 6, background: "#fff", border: "1px solid #e0e0f0", borderRadius: 6, padding: "3px 8px" }}>{logo}<div style={{ flex: 1 }} />{links}{cta}</div>}
      {id === "stacked" && <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}><div>{logo}</div><div style={{ display: "flex", gap: 4 }}>{link}{link}{link}</div></div>}
    </div>
  );
}

export function LayoutSelector({ appearance, onAppearanceField }: {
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
