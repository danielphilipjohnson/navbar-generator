import type { ProjectState, HistoryState } from "./store";
import { PROJECT_VERSION } from "./store";

export interface ProjectFile {
  app: "navcms";
  version: number;
  savedAt: number;
  state: ProjectState;
}

export function exportProjectJson(state: ProjectState): string {
  const file: ProjectFile = {
    app: "navcms",
    version: PROJECT_VERSION,
    savedAt: Date.now(),
    state,
  };
  return JSON.stringify(file, null, 2);
}

export function downloadProject(state: ProjectState): void {
  const json = exportProjectJson(state);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `navcms-project-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseProjectJson(raw: string): ProjectState | null {
  try {
    const parsed = JSON.parse(raw) as ProjectFile;
    if (!parsed || parsed.app !== "navcms") return null;
    if (parsed.version !== PROJECT_VERSION) return null;
    const s = parsed.state;
    if (!s || !Array.isArray(s.items) || !s.appearance || typeof s.appearance !== "object") return null;
    if (typeof s.selectedTemplate !== "string") return null;
    return s;
  } catch {
    return null;
  }
}

export function importProjectFile(file: File): Promise<ProjectState | null> {
  return file.text().then(parseProjectJson);
}

export function historyToProjectState(history: HistoryState): ProjectState {
  return history.present;
}
