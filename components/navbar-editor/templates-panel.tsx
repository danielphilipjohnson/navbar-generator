import { Check } from "lucide-react";
import { TEMPLATES } from "./templates";

export function TemplateThumb({ id }: { id: string }) {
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

export function TemplatesPanel({ selectedTemplate, onSelect }: { selectedTemplate: string; onSelect: (key: string) => void }) {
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
                <Check size={11} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
