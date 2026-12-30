import { describe, it, expect, beforeEach } from "vitest";
import { parseTheme, tailwindV4Importer, tailwindV3Importer, tokensJsonImporter, cssVarsImporter, resolveToken } from "@/lib/design-tokens";
import { saveTheme, listThemes, loadTheme, deleteTheme } from "@/lib/theme-store";

describe("tailwindV4Importer", () => {
  it("parses @theme color tokens", async () => {
    const css = `@theme {
      --color-brand-primary: #2563eb;
      --color-surface: #ffffff;
      --font-sans: Inter, sans-serif;
      --text-base: 1rem;
      --radius-md: 0.375rem;
      --shadow-menu: 0 8px 30px rgba(0,0,0,0.12);
    }`;
    const tokens = await tailwindV4Importer.parse({ format: "tailwind-v4", content: css });
    expect(tokens.colors["brand-primary"]).toBe("#2563eb");
    expect(tokens.colors["surface"]).toBe("#ffffff");
    expect(tokens.fontFamily["sans"]).toEqual(["Inter", "sans-serif"]);
    expect(tokens.fontSize["base"]).toBe("1rem");
    expect(tokens.borderRadius["md"]).toBe("0.375rem");
    expect(tokens.shadows["menu"]).toBe("0 8px 30px rgba(0,0,0,0.12)");
  });

  it("parses a full @theme file: colors, fonts, sizes, weights, spacing, radius, shadows, breakpoints", async () => {
    const css = `@import "tailwindcss";

@theme {
  --color-primary: #355e3b;
  --color-primary-hover: #27472c;
  --color-secondary: #a3b18a;
  --color-accent: #c28e5c;
  --color-background: #f7f5ef;
  --color-surface: #ffffff;
  --color-foreground: #26332b;
  --color-muted: #e7e9e2;
  --color-muted-foreground: #6b756c;
  --color-border: #d6dbd2;
  --color-success: #388e3c;
  --color-warning: #d97706;
  --color-error: #dc2626;

  --font-sans: "Inter", sans-serif;
  --font-serif: "Georgia", serif;
  --font-mono: "JetBrains Mono", monospace;

  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;

  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  --spacing: 4px;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;
  --radius-2xl: 24px;

  --shadow-sm: 0 1px 3px #26332b14;
  --shadow-md: 0 4px 12px #26332b1a;
  --shadow-lg: 0 8px 24px #26332b26;

  --breakpoint-sm: 40rem;
  --breakpoint-md: 48rem;
  --breakpoint-lg: 64rem;
  --breakpoint-xl: 80rem;
  --breakpoint-2xl: 96rem;
}`;
    const tokens = await tailwindV4Importer.parse({ format: "tailwind-v4", content: css });
    expect(tokens.colors["primary"]).toBe("#355e3b");
    expect(tokens.colors["primary-hover"]).toBe("#27472c");
    expect(tokens.colors["muted-foreground"]).toBe("#6b756c");
    expect(tokens.colors["error"]).toBe("#dc2626");
    expect(Object.keys(tokens.colors)).toHaveLength(13);
    expect(tokens.fontFamily["sans"]).toEqual(["Inter", "sans-serif"]);
    expect(tokens.fontFamily["mono"]).toEqual(["JetBrains Mono", "monospace"]);
    expect(tokens.fontSize["xs"]).toBe("0.75rem");
    expect(tokens.fontSize["xl"]).toBe("1.25rem");
    expect(tokens.fontWeight["normal"]).toBe("400");
    expect(tokens.fontWeight["bold"]).toBe("700");
    expect(tokens.fontFamily["weight-normal"]).toBeUndefined();
    expect(tokens.spacing["base"]).toBe("4px");
    expect(tokens.borderRadius["2xl"]).toBe("24px");
    expect(tokens.shadows["lg"]).toBe("0 8px 24px #26332b26");
    expect(tokens.breakpoints["sm"]).toBe("40rem");
    expect(tokens.breakpoints["2xl"]).toBe("96rem");
  });

  it("normalizes em-dashes and curly quotes from copy-paste", async () => {
    const css = `@theme {
      —color-primary: #355e3b;
      –color-accent: #c28e5c;
      —font-sans: “Inter”, sans-serif;
      —font-weight-bold: 700;
    }`;
    const tokens = await tailwindV4Importer.parse({ format: "tailwind-v4", content: css });
    expect(tokens.colors["primary"]).toBe("#355e3b");
    expect(tokens.colors["accent"]).toBe("#c28e5c");
    expect(tokens.fontFamily["sans"]).toEqual(["Inter", "sans-serif"]);
    expect(tokens.fontWeight["bold"]).toBe("700");
  });
});

describe("tailwindV3Importer (safe, no eval)", () => {
  it("parses declarative JS config without executing code", async () => {
    const config = `
      module.exports = {
        theme: {
          extend: {
            colors: { brand: '#6366f1', surface: '#fff' },
            fontFamily: { sans: ['Inter', 'sans-serif'] },
            borderRadius: { brand: '0.75rem' },
            boxShadow: { menu: '0 4px 12px rgba(0,0,0,0.1)' },
          }
        }
      }
    `;
    const tokens = await tailwindV3Importer.parse({ format: "tailwind-v3", content: config });
    expect(tokens.colors["brand"]).toBe("#6366f1");
    expect(tokens.fontFamily["sans"]).toBeDefined();
    expect(tokens.borderRadius["brand"]).toBe("0.75rem");
    expect(tokens.shadows["menu"]).toBeDefined();
  });

  it("does not execute arbitrary code in config", async () => {
    const malicious = `module.exports = { theme: { extend: { colors: {} } } }; process.exit(1);`;
    const tokens = await tailwindV3Importer.parse({ format: "tailwind-v3", content: malicious });
    expect(tokens).toBeDefined();
  });
});

describe("tokensJsonImporter (DTCG)", () => {
  it("parses W3C design tokens JSON", async () => {
    const json = JSON.stringify({
      color: { brand: { primary: { value: "#2563eb" } }, surface: { value: "#ffffff" } },
      fontFamily: { sans: { value: "Inter, sans-serif" } },
    });
    const tokens = await tokensJsonImporter.parse({ format: "tokens-json", content: json });
    expect(tokens.colors["brand-primary"]).toBe("#2563eb");
    expect(tokens.colors["surface"]).toBe("#ffffff");
  });
});

describe("cssVarsImporter", () => {
  it("parses CSS custom properties", async () => {
    const css = `:root { --brand: #6366f1; --color-surface: #fff; }`;
    const tokens = await cssVarsImporter.parse({ format: "css-vars", content: css });
    expect(tokens.colors["brand"]).toBe("#6366f1");
    expect(tokens.colors["surface"]).toBe("#fff");
  });
});

describe("parseTheme dispatch", () => {
  it("routes to the correct importer", async () => {
    const tokens = await parseTheme({ format: "tailwind-v4", content: "@theme { --color-x: #000; }" });
    expect(tokens.colors["x"]).toBe("#000");
  });
});

describe("resolveToken", () => {
  const tokens = {
    colors: { brand: "#6366f1" },
    fontFamily: { sans: ["Inter"] },
    fontSize: { base: "1rem" },
    fontWeight: { medium: "500" },
    spacing: {}, borderRadius: { md: "0.375rem" }, shadows: { menu: "0 4px 12px" },
    breakpoints: {}, zIndex: {},
  };
  it("resolves colour slots from colors", () => {
    expect(resolveToken("linkColor", { kind: "token", token: "brand" }, tokens)).toBe("#6366f1");
  });
  it("resolves fontFamily from fontFamily", () => {
    expect(resolveToken("fontFamily", { kind: "token", token: "sans" }, tokens)).toBe("Inter");
  });
  it("resolves borderRadius from borderRadius", () => {
    expect(resolveToken("borderRadius", { kind: "token", token: "md" }, tokens)).toBe("0.375rem");
  });
  it("returns custom value directly", () => {
    expect(resolveToken("linkColor", { kind: "custom", value: "#ff0000" }, tokens)).toBe("#ff0000");
  });
});

describe("theme-store", () => {
  beforeEach(() => localStorage.clear());

  it("saves, lists, loads and deletes themes", () => {
    const tokens = { colors: { brand: "#6366f1" }, fontFamily: {}, fontSize: {}, fontWeight: {}, spacing: {}, borderRadius: {}, shadows: {}, breakpoints: {}, zIndex: {} };
    const mappings = {} as never;
    saveTheme({ name: "Acme", version: 1, createdAt: Date.now(), tokens: { light: tokens, dark: tokens }, fonts: [], mappings });
    expect(listThemes()).toHaveLength(1);
    expect(listThemes()[0].name).toBe("Acme");
    const loaded = loadTheme("Acme", "light");
    expect(loaded?.tokens.colors["brand"]).toBe("#6366f1");
    deleteTheme("Acme");
    expect(listThemes()).toHaveLength(0);
  });

  it("increments version on re-save", () => {
    const tokens = { colors: {}, fontFamily: {}, fontSize: {}, fontWeight: {}, spacing: {}, borderRadius: {}, shadows: {}, breakpoints: {}, zIndex: {} };
    const def = { name: "Test", version: 1, createdAt: Date.now(), tokens: { light: tokens, dark: tokens }, fonts: [], mappings: {} as never };
    saveTheme(def);
    saveTheme(def);
    expect(listThemes()[0].version).toBe(2);
  });
});
