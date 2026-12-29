import type { ProjectState } from "./store";
import { PROJECT_VERSION } from "./store";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const DANGEROUS_URL_SCHEMES = ["javascript:", "data:", "vbscript:", "file:"];

export function validateUrl(href: string): string | null {
  if (typeof href !== "string") return "href must be a string";
  const trimmed = href.trim();
  if (trimmed === "") return null;
  const lower = trimmed.toLowerCase();
  for (const scheme of DANGEROUS_URL_SCHEMES) {
    if (lower.startsWith(scheme)) return `unsafe URL scheme: ${scheme}`;
  }
  if (trimmed.startsWith("/") || trimmed.startsWith("#") || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:")) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return `unsafe protocol: ${url.protocol}`;
    return null;
  } catch {
    return "invalid URL format";
  }
}

function validateAppearance(a: unknown, errors: string[]): void {
  if (!a || typeof a !== "object") {
    errors.push("appearance must be an object");
    return;
  }
  const app = a as Record<string, unknown>;
  const stringFields = ["logo", "brandColor", "fontFamily", "fontWeight", "bgColor", "textColor", "hoverBg", "activeBg", "borderColor", "unit", "menuAlignment", "shadowIntensity", "animationEffect", "openOn", "closeBehaviour"] as const;
  for (const f of stringFields) {
    if (app[f] !== undefined && typeof app[f] !== "string") errors.push(`appearance.${f} must be a string`);
  }
  const numberFields = ["fontSize", "lineHeight", "height", "menuWidth", "padding", "paddingY", "margin", "borderRadius", "borderWidth", "shadowBlur", "animationDuration", "openDelay"] as const;
  for (const f of numberFields) {
    if (app[f] !== undefined && (typeof app[f] !== "number" || !Number.isFinite(app[f] as number))) errors.push(`appearance.${f} must be a finite number`);
  }
  if (app.menuShadow !== undefined && typeof app.menuShadow !== "boolean") errors.push("appearance.menuShadow must be a boolean");
}

function validateNavItem(item: unknown, path: string, errors: string[]): void {
  if (!item || typeof item !== "object") {
    errors.push(`${path} must be an object`);
    return;
  }
  const it = item as Record<string, unknown>;
  if (typeof it.label !== "string") errors.push(`${path}.label must be a string`);
  if (typeof it.href !== "string") errors.push(`${path}.href must be a string`);
  else {
    const urlErr = validateUrl(it.href);
    if (urlErr) errors.push(`${path}.href: ${urlErr}`);
  }
  if (it.type !== "link" && it.type !== "dropdown" && it.type !== "mega") errors.push(`${path}.type must be link|dropdown|mega`);
  if (it.type === "dropdown" && !Array.isArray(it.children)) errors.push(`${path}.children must be an array for dropdown`);
  if (it.type === "mega" && !Array.isArray(it.columns)) errors.push(`${path}.columns must be an array for mega`);
  if (Array.isArray(it.children)) {
    it.children.forEach((c, i) => validateNavItem(c, `${path}.children[${i}]`, errors));
  }
}

export function validateProjectState(state: unknown): ValidationResult {
  const errors: string[] = [];
  if (!state || typeof state !== "object") {
    return { valid: false, errors: ["state must be an object"] };
  }
  const s = state as Record<string, unknown>;
  if (typeof s.version !== "number") errors.push("version must be a number");
  if (!Array.isArray(s.items)) errors.push("items must be an array");
  else s.items.forEach((item, i) => validateNavItem(item, `items[${i}]`, errors));
  validateAppearance(s.appearance, errors);
  if (s.selectedId !== null && typeof s.selectedId !== "string") errors.push("selectedId must be string or null");
  if (s.selectedIds !== undefined && (!Array.isArray(s.selectedIds) || s.selectedIds.some(id => typeof id !== "string"))) errors.push("selectedIds must be an array of strings");
  if (typeof s.selectedTemplate !== "string") errors.push("selectedTemplate must be a string");
  const viewModes = ["preview", "structure"];
  if (!viewModes.includes(s.view as string)) errors.push("view must be preview|structure");
  const panels = ["edit", "settings", "templates"];
  if (!panels.includes(s.sidePanel as string)) errors.push("sidePanel must be edit|settings|templates");
  const devices = ["desktop", "tablet", "mobile"];
  if (!devices.includes(s.device as string)) errors.push("device must be desktop|tablet|mobile");
  if (s.tokens !== undefined && (typeof s.tokens !== "object" || s.tokens === null || Array.isArray(s.tokens))) errors.push("tokens must be an object");
  if (s.mappings !== undefined && (typeof s.mappings !== "object" || s.mappings === null || Array.isArray(s.mappings))) errors.push("mappings must be an object");
  if (s.themeMode !== undefined && s.themeMode !== "light" && s.themeMode !== "dark") errors.push("themeMode must be light|dark");
  if (s.customFonts !== undefined && !Array.isArray(s.customFonts)) errors.push("customFonts must be an array");
  if (s.appearance && typeof s.appearance === "object") {
    const a = s.appearance as Record<string, unknown>;
    if (a.a11y !== undefined && (typeof a.a11y !== "object" || a.a11y === null)) errors.push("appearance.a11y must be an object");
    if (a.responsiveOverrides !== undefined && (typeof a.responsiveOverrides !== "object" || a.responsiveOverrides === null)) errors.push("appearance.responsiveOverrides must be an object");
  }
  return { valid: errors.length === 0, errors };
}

export function migrateProject(parsed: { version: number; state: unknown }): ProjectState | null {
  if (parsed.version > PROJECT_VERSION) return null;
  if (parsed.version === PROJECT_VERSION) {
    const result = validateProjectState(parsed.state);
    if (!result.valid) return null;
    const state = parsed.state as ProjectState;
    return {
      ...state,
      selectedSub: state.selectedSub ?? null,
      selectedIds: state.selectedIds ?? (state.selectedId ? [state.selectedId] : []),
    };
  }
  return null;
}
