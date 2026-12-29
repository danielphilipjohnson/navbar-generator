import type { ThemeDefinition, ThemeMode, DesignTokens, SemanticMappings, CustomFont } from "@/lib/design-tokens";

const THEMES_KEY = "navcms-themes-v1";

export function saveTheme(def: ThemeDefinition): void {
  try {
    const raw = localStorage.getItem(THEMES_KEY);
    const themes: ThemeDefinition[] = raw ? JSON.parse(raw) : [];
    const idx = themes.findIndex(t => t.name === def.name);
    const entry = { ...def, version: idx >= 0 ? themes[idx].version + 1 : 1 };
    if (idx >= 0) themes[idx] = entry;
    else themes.push(entry);
    localStorage.setItem(THEMES_KEY, JSON.stringify(themes));
  } catch {
    // storage unavailable
  }
}

export function listThemes(): ThemeDefinition[] {
  try {
    const raw = localStorage.getItem(THEMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function loadTheme(name: string, mode: ThemeMode): { tokens: DesignTokens; mappings: SemanticMappings; fonts: CustomFont[] } | null {
  const theme = listThemes().find(t => t.name === name);
  if (!theme) return null;
  return {
    tokens: theme.tokens[mode] ?? theme.tokens.light,
    mappings: theme.mappings,
    fonts: theme.fonts,
  };
}

export function deleteTheme(name: string): void {
  try {
    const themes = listThemes().filter(t => t.name !== name);
    localStorage.setItem(THEMES_KEY, JSON.stringify(themes));
  } catch {
    // storage unavailable
  }
}
