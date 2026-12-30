export interface DesignTokens {
  colors: Record<string, string>;
  fontFamily: Record<string, string[]>;
  fontSize: Record<string, string>;
  fontWeight: Record<string, string>;
  spacing: Record<string, string>;
  borderRadius: Record<string, string>;
  shadows: Record<string, string>;
  breakpoints: Record<string, string>;
  zIndex: Record<string, string>;
}

export type ThemeMode = "light" | "dark";

export interface CustomFont {
  name: string;
  stylesheetUrl?: string;
  weights?: string[];
}

export interface TokenSet {
  light: DesignTokens;
  dark: DesignTokens;
}

export interface ThemeDefinition {
  name: string;
  version: number;
  createdAt: number;
  tokens: TokenSet;
  fonts: CustomFont[];
  mappings: SemanticMappings;
}

export type ThemeFormat = "tailwind-v4" | "tailwind-v3" | "css-vars" | "tokens-json";

export interface ThemeInput {
  format: ThemeFormat;
  content: string;
}

export interface ThemeImporter {
  format: ThemeFormat;
  supports(input: ThemeInput): boolean;
  parse(input: ThemeInput): Promise<DesignTokens>;
}

const emptyTokens = (): DesignTokens => ({
  colors: {},
  fontFamily: {},
  fontSize: {},
  fontWeight: {},
  spacing: {},
  borderRadius: {},
  shadows: {},
  breakpoints: {},
  zIndex: {},
});

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Normalize copy-pasted CSS: em/en dashes to `--`, curly quotes to straight. */
export function normalizeCssContent(content: string): string {
  return content
    .replace(/([{;\n\r\s])[—–]{1,2}(?=[a-zA-Z])/g, "$1--")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
}

/** Tailwind v4 `@theme { --color-brand-primary: #2563eb; ... }` */
export const tailwindV4Importer: ThemeImporter = {
  format: "tailwind-v4",
  supports: input => input.format === "tailwind-v4",
  parse: async input => {
    const tokens = emptyTokens();
    const body = normalizeCssContent(input.content).replace(/@theme\s*\{?/g, "").replace(/\}/g, "");
    const re = /--([a-z0-9-]+)\s*:\s*([^;]+);/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body)) !== null) {
      const [, rawKey, rawVal] = m;
      const key = rawKey.toLowerCase();
      const value = rawVal.trim();
      if (key.startsWith("color-")) tokens.colors[key.slice(6)] = value;
      else if (key.startsWith("font-weight-")) tokens.fontWeight[key.slice(12)] = value;
      else if (key.startsWith("font-")) tokens.fontFamily[key.slice(5)] = value.split(",").map(s => s.trim().replace(/^["']|["']$/g, ""));
      else if (key.startsWith("text-")) tokens.fontSize[key.slice(5)] = value;
      else if (key === "spacing") tokens.spacing["base"] = value;
      else if (key.startsWith("spacing-")) tokens.spacing[key.slice(8)] = value;
      else if (key.startsWith("radius-")) tokens.borderRadius[key.slice(7)] = value;
      else if (key.startsWith("shadow-")) tokens.shadows[key.slice(7)] = value;
      else if (key.startsWith("breakpoint-")) tokens.breakpoints[key.slice(11)] = value;
      else if (key.startsWith("z-")) tokens.zIndex[key.slice(2)] = value;
    }
    return tokens;
  },
};

/** Plain CSS custom properties, e.g. `:root { --brand-primary: #2563eb; }` */
export const cssVarsImporter: ThemeImporter = {
  format: "css-vars",
  supports: input => input.format === "css-vars",
  parse: async input => {
    const tokens = emptyTokens();
    const re = /--([a-z0-9-]+)\s*:\s*([^;]+);/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(normalizeCssContent(input.content))) !== null) {
      const key = m[1].toLowerCase();
      const value = m[2].trim();
      if (key.startsWith("color-")) tokens.colors[key.slice(6)] = value;
      else tokens.colors[key] = value;
    }
    return tokens;
  },
};

/** W3C design tokens JSON (`{ "color": { "brand": { "primary": { "value": "#2563eb" } } } }`) */
export const tokensJsonImporter: ThemeImporter = {
  format: "tokens-json",
  supports: input => input.format === "tokens-json",
  parse: async input => {
    const tokens = emptyTokens();
    const data = JSON.parse(input.content);
    const walk = (node: Record<string, unknown>, path: string[]) => {
      for (const [k, v] of Object.entries(node)) {
        if (v && typeof v === "object" && "value" in (v as object)) {
          const key = [...path, kebab(k)].join("-");
          const value = String((v as { value: unknown }).value);
          if (path[0] === "color") tokens.colors[key.replace(/^color-/, "")] = value;
          else if (path[0] === "fontFamily") tokens.fontFamily[key] = value.split(",").map(s => s.trim().replace(/^["']|["']$/g, ""));
          else if (path[0] === "fontSize") tokens.fontSize[key] = value;
          else if (path[0] === "fontWeight") tokens.fontWeight[key] = value;
          else if (path[0] === "spacing") tokens.spacing[key] = value;
          else if (path[0] === "borderRadius") tokens.borderRadius[key] = value;
          else if (path[0] === "boxShadow" || path[0] === "shadow") tokens.shadows[key] = value;
          else if (path[0] === "breakpoint") tokens.breakpoints[key] = value;
          else if (path[0] === "zIndex") tokens.zIndex[key] = value;
        } else if (v && typeof v === "object") {
          walk(v as Record<string, unknown>, [...path, kebab(k)]);
        }
      }
    };
    walk(data, []);
    return tokens;
  },
};

/**
 * Tailwind v3 config parser — safely handles declarative JS/TS config objects
 * without executing arbitrary code. Extracts theme.extend / theme tokens via
 * regex-based structural parsing (no eval, no Function constructor).
 */
export const tailwindV3Importer: ThemeImporter = {
  format: "tailwind-v3",
  supports: input => input.format === "tailwind-v3",
  parse: async input => {
    const tokens = emptyTokens();
    const content = input.content;

    const extractObject = (key: string): string | null => {
      const re = new RegExp(`${key}\\s*:\\s*\\{`, "g");
      const m = re.exec(content);
      if (!m) return null;
      let depth = 1;
      let i = m.index + m[0].length;
      while (i < content.length && depth > 0) {
        if (content[i] === "{") depth++;
        else if (content[i] === "}") depth--;
        i++;
      }
      return content.slice(m.index + m[0].length, i - 1);
    };

    const extractEntries = (objStr: string): [string, string][] => {
      const entries: [string, string][] = [];
      const re = /["']?([\w-]+)["']?\s*:\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^,]+?)(?:,|\n|$)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(objStr)) !== null) {
        let v = m[2].trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
        entries.push([m[1], v]);
      }
      return entries;
    };

    const themeObj = extractObject("theme") || extractObject("extend") || "";
    if (!themeObj) return tokens;

    const colorsObj = extractObject("colors");
    if (colorsObj) for (const [k, v] of extractEntries(colorsObj)) tokens.colors[k] = v;

    const fontFamilyObj = extractObject("fontFamily");
    if (fontFamilyObj) for (const [k, v] of extractEntries(fontFamilyObj)) tokens.fontFamily[k] = v.split(",").map(s => s.trim().replace(/^["']|["']$/g, ""));

    const fontSizeObj = extractObject("fontSize");
    if (fontSizeObj) for (const [k, v] of extractEntries(fontSizeObj)) tokens.fontSize[k] = v;

    const fontWeightObj = extractObject("fontWeight");
    if (fontWeightObj) for (const [k, v] of extractEntries(fontWeightObj)) tokens.fontWeight[k] = v;

    const spacingObj = extractObject("spacing");
    if (spacingObj) for (const [k, v] of extractEntries(spacingObj)) tokens.spacing[k] = v;

    const radiusObj = extractObject("borderRadius");
    if (radiusObj) for (const [k, v] of extractEntries(radiusObj)) tokens.borderRadius[k] = v;

    const shadowObj = extractObject("boxShadow");
    if (shadowObj) for (const [k, v] of extractEntries(shadowObj)) tokens.shadows[k] = v;

    const bpObj = extractObject("screens");
    if (bpObj) for (const [k, v] of extractEntries(bpObj)) tokens.breakpoints[k] = v;

    return tokens;
  },
};

export const themeImporters: ThemeImporter[] = [tailwindV4Importer, tailwindV3Importer, cssVarsImporter, tokensJsonImporter];

export async function parseTheme(input: ThemeInput): Promise<DesignTokens> {
  const importer = themeImporters.find(i => i.supports(input));
  if (!importer) throw new Error(`No importer for format: ${input.format}`);
  return importer.parse(input);
}

export type SemanticSlot =
  | "navbarBackground"
  | "linkColor"
  | "linkHover"
  | "linkActive"
  | "ctaBackground"
  | "ctaText"
  | "menuSurface"
  | "borderColor"
  | "fontFamily"
  | "fontSize"
  | "fontWeight"
  | "borderRadius"
  | "menuShadow";

export type TokenValue =
  | { kind: "inherit" }
  | { kind: "token"; token: string }
  | { kind: "custom"; value: string };

export type SemanticMappings = Record<SemanticSlot, TokenValue>;

export const SEMANTIC_SLOTS: { slot: SemanticSlot; label: string; group: string }[] = [
  { slot: "navbarBackground", label: "Navbar background", group: "Surface" },
  { slot: "menuSurface", label: "Menu surface", group: "Surface" },
  { slot: "linkColor", label: "Link colour", group: "Foreground" },
  { slot: "linkHover", label: "Link hover", group: "Interaction" },
  { slot: "linkActive", label: "Link active", group: "Interaction" },
  { slot: "ctaBackground", label: "CTA background", group: "Button" },
  { slot: "ctaText", label: "CTA text", group: "Button" },
  { slot: "borderColor", label: "Border colour", group: "Borders" },
  { slot: "borderRadius", label: "Border radius", group: "Borders" },
  { slot: "menuShadow", label: "Menu shadow", group: "Effects" },
  { slot: "fontFamily", label: "Font family", group: "Typography" },
  { slot: "fontSize", label: "Font size", group: "Typography" },
  { slot: "fontWeight", label: "Font weight", group: "Typography" },
];

/** Example import shown in the token mapper until a real theme is imported. */
export const EXAMPLE_TOKENS: DesignTokens = {
  colors: {
    "brand-primary": "#2563eb",
    "brand-secondary": "#0f172a",
    surface: "#ffffff",
    muted: "#64748b",
    accent: "#f59e0b",
  },
  fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
  fontSize: { sm: "0.875rem", base: "1rem" },
  fontWeight: { medium: "500", bold: "700" },
  spacing: { 2: "0.5rem", 4: "1rem", 8: "2rem" },
  borderRadius: { md: "0.375rem", brand: "0.75rem" },
  shadows: { menu: "0 8px 30px rgba(0,0,0,0.12)" },
  breakpoints: { sm: "640px", md: "768px" },
  zIndex: { menu: "100" },
};

export const DEFAULT_MAPPINGS: SemanticMappings = {
  navbarBackground: { kind: "token", token: "surface" },
  linkColor: { kind: "token", token: "brand-secondary" },
  linkHover: { kind: "token", token: "brand-primary" },
  linkActive: { kind: "token", token: "brand-primary" },
  ctaBackground: { kind: "token", token: "brand-primary" },
  ctaText: { kind: "token", token: "surface" },
  menuSurface: { kind: "token", token: "surface" },
  borderColor: { kind: "inherit" },
  fontFamily: { kind: "token", token: "sans" },
  fontSize: { kind: "token", token: "base" },
  fontWeight: { kind: "token", token: "medium" },
  borderRadius: { kind: "token", token: "md" },
  menuShadow: { kind: "token", token: "menu" },
};

/** Resolve a mapped value to a concrete CSS colour for previews. */
export function resolveTokenValue(v: TokenValue, tokens: DesignTokens): string | undefined {
  if (v.kind === "custom") return v.value;
  if (v.kind === "token") return tokens.colors[v.token];
  return undefined;
}

/** Resolve a token reference against the appropriate token category. */
export function resolveToken(slot: SemanticSlot, v: TokenValue, tokens: DesignTokens): string | undefined {
  if (v.kind === "custom") return v.value;
  if (v.kind !== "token") return undefined;
  switch (slot) {
    case "fontFamily": return tokens.fontFamily[v.token]?.join(", ");
    case "fontSize": return tokens.fontSize[v.token];
    case "fontWeight": return tokens.fontWeight[v.token];
    case "borderRadius": return tokens.borderRadius[v.token];
    case "menuShadow": return tokens.shadows[v.token];
    default: return tokens.colors[v.token];
  }
}

/** Tailwind class for a mapped colour slot, referencing the original token name. */
export function tokenClass(prefix: string, v: TokenValue): string | undefined {
  if (v.kind === "token") return `${prefix}-${v.token}`;
  if (v.kind === "custom") return `${prefix}-[${v.value}]`;
  return undefined;
}
