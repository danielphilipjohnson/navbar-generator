import type { ProjectState, HistoryState } from "./store";
import { PROJECT_VERSION } from "./store";
import { migrateProject } from "./validation";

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
    return migrateProject({ version: parsed.version, state: parsed.state });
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
