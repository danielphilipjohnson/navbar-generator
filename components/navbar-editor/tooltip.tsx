import { useState, type ReactNode } from "react";
import { useMediaQuery } from "./use-media-query";

export function Tooltip({
  label,
  children,
  side = "top",
}: {
  label: string;
  children: ReactNode;
  side?: "top" | "bottom";
}) {
  const [open, setOpen] = useState(false);
  const isTouch = useMediaQuery("(hover: none)");
  return (
    <span
      style={{ position: "relative", display: "inline-flex", alignItems: "center" }}
      onMouseEnter={() => { if (!isTouch) setOpen(true); }}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => { if (!isTouch) setOpen(true); }}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && !isTouch && (
        <span
          role="tooltip"
          style={{
            position: "absolute",
            ...(side === "top" ? { bottom: "calc(100% + 6px)" } : { top: "calc(100% + 6px)" }),
            left: "50%",
            transform: "translateX(-50%)",
            background: "#1a1a2e",
            color: "#fff",
            fontSize: 11,
            fontWeight: 500,
            lineHeight: 1.4,
            padding: "4px 8px",
            borderRadius: 6,
            whiteSpace: "nowrap",
            zIndex: 1000,
            pointerEvents: "none",
            boxShadow: "0 4px 14px rgba(0,0,0,0.25)",
          }}
        >
          {label}
        </span>
      )}
    </span>
  );
}
