import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "28px 16px",
        gap: 8,
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: "#f4f4f8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#c4b5fd",
        }}
      >
        <Icon size={20} />
      </div>
      <div style={{ fontSize: 13, fontWeight: 700, color: "#6b7280" }}>{title}</div>
      {description && (
        <div style={{ fontSize: 12, lineHeight: 1.5, color: "#9ca3af", maxWidth: 260 }}>{description}</div>
      )}
      {action}
    </div>
  );
}
