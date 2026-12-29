import type { DesignTokens } from "@/lib/design-tokens";

// ── Figma design token import ───────────────────────────────
// Supports Figma Tokens plugin JSON exports and Figma Variables API responses.

export interface FigmaTokenNode {
  value?: string | number;
  type?: string;
  $value?: string | number;
  $type?: string;
}

export function parseFigmaTokens(json: string): DesignTokens {
  const tokens: DesignTokens = {
    colors: {}, fontFamily: {}, fontSize: {}, fontWeight: {},
    spacing: {}, borderRadius: {}, shadows: {}, breakpoints: {}, zIndex: {},
  };
  const data = JSON.parse(json);

  const walk = (node: Record<string, unknown>, path: string[]) => {
    for (const [k, v] of Object.entries(node)) {
      if (v && typeof v === "object") {
        const val = (v as FigmaTokenNode).value ?? (v as FigmaTokenNode).$value;
        const type = (v as FigmaTokenNode).type ?? (v as FigmaTokenNode).$type;
        if (val !== undefined && type) {
          const key = [...path, k].join("-").toLowerCase().replace(/[^a-z0-9-]/g, "");
          const strVal = String(val);
          switch (type) {
            case "color": tokens.colors[key] = strVal; break;
            case "fontFamily": tokens.fontFamily[key] = [strVal]; break;
            case "fontSize": tokens.fontSize[key] = strVal; break;
            case "fontWeight": tokens.fontWeight[key] = strVal; break;
            case "spacing": tokens.spacing[key] = strVal; break;
            case "borderRadius": tokens.borderRadius[key] = strVal; break;
            case "boxShadow": case "shadow": tokens.shadows[key] = strVal; break;
            case "sizing": tokens.spacing[key] = strVal; break;
          }
        } else if (v && typeof v === "object") {
          walk(v as Record<string, unknown>, [...path, k]);
        }
      }
    }
  };
  walk(data, []);
  return tokens;
}

// Figma Variables API format: { "VariableID:1": { name, resolvedType, valuesByMode } }
export function parseFigmaVariables(json: string): DesignTokens {
  const tokens: DesignTokens = {
    colors: {}, fontFamily: {}, fontSize: {}, fontWeight: {},
    spacing: {}, borderRadius: {}, shadows: {}, breakpoints: {}, zIndex: {},
  };
  const data = JSON.parse(json);
  const variables = data.variables ?? data;
  for (const v of Object.values(variables) as Record<string, unknown>[]) {
    const name = String(v.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const type = String(v.resolvedType ?? v.type ?? "");
    const values = v.valuesByMode ?? v.value;
    const val = values && typeof values === "object" && !Array.isArray(values) ? Object.values(values)[0] : values;
    if (val === undefined) continue;
    const strVal = typeof val === "object" ? JSON.stringify(val) : String(val);
    if (type === "COLOR") tokens.colors[name] = strVal;
    else if (type === "FLOAT") {
      if (name.includes("radius")) tokens.borderRadius[name] = strVal;
      else if (name.includes("space") || name.includes("gap")) tokens.spacing[name] = strVal;
      else tokens.fontSize[name] = strVal;
    } else if (type === "STRING") tokens.fontFamily[name] = [strVal];
  }
  return tokens;
}
