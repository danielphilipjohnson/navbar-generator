import type { DesignTokens } from "@/lib/design-tokens";

export const FULL_TAILWIND_V4_THEME = `@import “tailwindcss”;

@theme {
  /* Brand colours */
  —color-primary: #355e3b;
  —color-primary-hover: #27472c;
  —color-secondary: #a3b18a;
  —color-accent: #c28e5c;

  /* Surface colours */
  —color-background: #f7f5ef;
  —color-surface: #ffffff;
  —color-foreground: #26332b;
  —color-muted: #e7e9e2;
  —color-muted-foreground: #6b756c;
  —color-border: #d6dbd2;

  /* Semantic colours */
  —color-success: #388e3c;
  —color-warning: #d97706;
  —color-error: #dc2626;

  /* Typography */
  —font-sans: “Inter”, sans-serif;
  —font-serif: “Georgia”, serif;
  —font-mono: “JetBrains Mono”, monospace;

  —text-xs: 0.75rem;
  —text-sm: 0.875rem;
  —text-base: 1rem;
  —text-lg: 1.125rem;
  —text-xl: 1.25rem;

  —font-weight-normal: 400;
  —font-weight-medium: 500;
  —font-weight-semibold: 600;
  —font-weight-bold: 700;

  /* Spacing */
  —spacing: 4px;

  /* Border radius */
  —radius-sm: 4px;
  —radius-md: 8px;
  —radius-lg: 12px;
  —radius-xl: 16px;
  —radius-2xl: 24px;

  /* Shadows */
  —shadow-sm: 0 1px 3px #26332b14;
  —shadow-md: 0 4px 12px #26332b1a;
  —shadow-lg: 0 8px 24px #26332b26;

  /* Responsive breakpoints */
  —breakpoint-sm: 40rem;
  —breakpoint-md: 48rem;
  —breakpoint-lg: 64rem;
  —breakpoint-xl: 80rem;
  —breakpoint-2xl: 96rem;
}
`;

export const EXPECTED_FULL_TAILWIND_V4_TOKENS: DesignTokens = {
  colors: {
    primary: "#355e3b",
    "primary-hover": "#27472c",
    secondary: "#a3b18a",
    accent: "#c28e5c",
    background: "#f7f5ef",
    surface: "#ffffff",
    foreground: "#26332b",
    muted: "#e7e9e2",
    "muted-foreground": "#6b756c",
    border: "#d6dbd2",
    success: "#388e3c",
    warning: "#d97706",
    error: "#dc2626",
  },
  fontFamily: {
    sans: ["Inter", "sans-serif"],
    serif: ["Georgia", "serif"],
    mono: ["JetBrains Mono", "monospace"],
  },
  fontSize: {
    xs: "0.75rem",
    sm: "0.875rem",
    base: "1rem",
    lg: "1.125rem",
    xl: "1.25rem",
  },
  fontWeight: {
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
  },
  spacing: {
    base: "4px",
  },
  borderRadius: {
    sm: "4px",
    md: "8px",
    lg: "12px",
    xl: "16px",
    "2xl": "24px",
  },
  shadows: {
    sm: "0 1px 3px #26332b14",
    md: "0 4px 12px #26332b1a",
    lg: "0 8px 24px #26332b26",
  },
  breakpoints: {
    sm: "40rem",
    md: "48rem",
    lg: "64rem",
    xl: "80rem",
    "2xl": "96rem",
  },
  zIndex: {},
};
