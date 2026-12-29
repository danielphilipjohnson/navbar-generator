import { createContext, useContext } from "react";
import { Check, Info, AlertCircle, X } from "lucide-react";

export type ToastKind = "success" | "info" | "error";

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

export type PushToast = (message: string, kind?: ToastKind) => void;

export const ToastContext = createContext<PushToast>(() => {});

export function useToast(): PushToast {
  return useContext(ToastContext);
}

let toastCounter = 0;

export function makeToast(message: string, kind: ToastKind = "info"): ToastItem {
  toastCounter += 1;
  return { id: toastCounter, message, kind };
}

const kindStyle: Record<ToastKind, { icon: typeof Check; color: string; bg: string; border: string }> = {
  success: { icon: Check, color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" },
  info: { icon: Info, color: "#6366f1", bg: "#eef2ff", border: "#c7d2fe" },
  error: { icon: AlertCircle, color: "#ef4444", bg: "#fef2f2", border: "#fecaca" },
};

export function ToastViewport({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div
      aria-live="polite"
      style={{ position: "fixed", bottom: 20, right: 20, zIndex: 1000, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}
    >
      {toasts.map(t => {
        const s = kindStyle[t.kind];
        const Icon = s.icon;
        return (
          <div
            key={t.id}
            role="status"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: s.bg,
              border: `1px solid ${s.border}`,
              borderRadius: 10,
              padding: "10px 12px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
              pointerEvents: "auto",
              maxWidth: 340,
              animation: "fadeIn 0.15s ease",
            }}
          >
            <Icon size={14} color={s.color} style={{ flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: "#1a1a2e", lineHeight: 1.4 }}>{t.message}</span>
            <button
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", color: "#9ca3af", flexShrink: 0 }}
            >
              <X size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
