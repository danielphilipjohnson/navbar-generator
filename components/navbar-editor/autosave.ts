import type { ProjectState } from "./store";
import { PROJECT_VERSION } from "./store";

const STORAGE_KEY = "navcms-draft-v1";

export interface SavedDraft {
  savedAt: number;
  version: number;
  state: ProjectState;
}

export function saveDraft(state: ProjectState): void {
  try {
    const draft: SavedDraft = {
      savedAt: Date.now(),
      version: PROJECT_VERSION,
      state,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // storage full or unavailable — fail silently
  }
}

export function loadDraft(): ProjectState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDraft;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version !== PROJECT_VERSION) return null;
    const s = parsed.state;
    if (!s || !Array.isArray(s.items) || !s.appearance || typeof s.appearance !== "object") return null;
    return s;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
