import type { ProjectState } from "@/components/navbar-editor/store";

// ── Types ────────────────────────────────────────────────────

export interface ClientProject {
  id: string;
  name: string;
  client: string;
  description: string;
  createdAt: number;
  updatedAt: number;
  state: ProjectState;
  tags: string[];
}

export interface ProjectVersion {
  projectId: string;
  version: number;
  label: string;
  createdAt: number;
  state: ProjectState;
}

export interface ReviewComment {
  id: string;
  projectId: string;
  author: string;
  text: string;
  itemId?: string;
  createdAt: number;
  resolved: boolean;
}

export interface SectionTemplate {
  id: string;
  name: string;
  description: string;
  items: ProjectState["items"];
  createdAt: number;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ApprovalSnapshot {
  id: string;
  projectId: string;
  label: string;
  approvedBy: string;
  createdAt: number;
  state: ProjectState;
}

// ── Storage keys ──────────────────────────────────────────────

const KEYS = {
  projects: "navcms-projects-v1",
  versions: "navcms-versions-v1",
  comments: "navcms-comments-v1",
  templates: "navcms-section-templates-v1",
  checklists: "navcms-checklists-v1",
  snapshots: "navcms-snapshots-v1",
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage full */ }
}

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// ── Projects ─────────────────────────────────────────────────

export function listProjects(): ClientProject[] {
  return read<ClientProject[]>(KEYS.projects, []);
}

export function saveProject(project: Omit<ClientProject, "id" | "createdAt" | "updatedAt"> & { id?: string }): ClientProject {
  const projects = listProjects();
  const now = Date.now();
  if (project.id) {
    const idx = projects.findIndex(p => p.id === project.id);
    const updated: ClientProject = { ...projects[idx], ...project, id: project.id, updatedAt: now };
    projects[idx] = updated;
    write(KEYS.projects, projects);
    return updated;
  }
  const created: ClientProject = { ...project, id: uid(), createdAt: now, updatedAt: now };
  projects.push(created);
  write(KEYS.projects, projects);
  return created;
}

export function getProject(id: string): ClientProject | null {
  return listProjects().find(p => p.id === id) ?? null;
}

export function deleteProject(id: string): void {
  write(KEYS.projects, listProjects().filter(p => p.id !== id));
}

export function duplicateProject(id: string, newName?: string): ClientProject | null {
  const src = getProject(id);
  if (!src) return null;
  return saveProject({
    name: newName ?? `${src.name} (copy)`,
    client: src.client,
    description: src.description,
    state: src.state,
    tags: [...src.tags],
  });
}

// ── Versions ──────────────────────────────────────────────────

export function listVersions(projectId: string): ProjectVersion[] {
  return read<ProjectVersion[]>(KEYS.versions, []).filter(v => v.projectId === projectId);
}

export function saveVersion(projectId: string, state: ProjectState, label: string): ProjectVersion {
  const versions = read<ProjectVersion[]>(KEYS.versions, []);
  const existing = versions.filter(v => v.projectId === projectId);
  const v: ProjectVersion = {
    projectId,
    version: existing.length > 0 ? Math.max(...existing.map(x => x.version)) + 1 : 1,
    label,
    createdAt: Date.now(),
    state,
  };
  versions.push(v);
  write(KEYS.versions, versions);
  return v;
}

export function getVersion(projectId: string, version: number): ProjectVersion | null {
  return listVersions(projectId).find(v => v.version === version) ?? null;
}

// ── Comments ────────────────────────────────────────────────

export function listComments(projectId: string): ReviewComment[] {
  return read<ReviewComment[]>(KEYS.comments, []).filter(c => c.projectId === projectId);
}

export function addComment(projectId: string, author: string, text: string, itemId?: string): ReviewComment {
  const comments = read<ReviewComment[]>(KEYS.comments, []);
  const c: ReviewComment = { id: uid(), projectId, author, text, itemId, createdAt: Date.now(), resolved: false };
  comments.push(c);
  write(KEYS.comments, comments);
  return c;
}

export function toggleCommentResolved(id: string): void {
  const comments = read<ReviewComment[]>(KEYS.comments, []);
  const idx = comments.findIndex(c => c.id === id);
  if (idx >= 0) {
    comments[idx] = { ...comments[idx], resolved: !comments[idx].resolved };
    write(KEYS.comments, comments);
  }
}

// ── Section templates ───────────────────────────────────────

export function listSectionTemplates(): SectionTemplate[] {
  return read<SectionTemplate[]>(KEYS.templates, []);
}

export function saveSectionTemplate(name: string, description: string, items: ProjectState["items"]): SectionTemplate {
  const templates = listSectionTemplates();
  const t: SectionTemplate = { id: uid(), name, description, items, createdAt: Date.now() };
  templates.push(t);
  write(KEYS.templates, templates);
  return t;
}

export function deleteSectionTemplate(id: string): void {
  write(KEYS.templates, listSectionTemplates().filter(t => t.id !== id));
}

// ── Delivery checklist ────────────────────────────────────────

const DEFAULT_CHECKLIST: Omit<ChecklistItem, "id">[] = [
  { label: "Accessibility: focus rings, ARIA, reduced motion", done: false },
  { label: "Responsive: mobile, tablet, desktop verified", done: false },
  { label: "Export: all 5 formats generate without errors", done: false },
  { label: "Tokens: semantic mappings reference valid tokens", done: false },
  { label: "URLs: all hrefs validated and safe", done: false },
  { label: "Content: labels and descriptions reviewed", done: false },
];

export function getChecklist(projectId: string): ChecklistItem[] {
  const all = read<Record<string, ChecklistItem[]>>(KEYS.checklists, {});
  if (!all[projectId]) {
    all[projectId] = DEFAULT_CHECKLIST.map(d => ({ ...d, id: uid() }));
    write(KEYS.checklists, all);
  }
  return all[projectId];
}

export function toggleChecklistItem(projectId: string, itemId: string): void {
  const all = read<Record<string, ChecklistItem[]>>(KEYS.checklists, {});
  const items = all[projectId] ?? [];
  const idx = items.findIndex(i => i.id === itemId);
  if (idx >= 0) {
    items[idx] = { ...items[idx], done: !items[idx].done };
    all[projectId] = items;
    write(KEYS.checklists, all);
  }
}

// ── Approval snapshots ────────────────────────────────────────

export function listSnapshots(projectId: string): ApprovalSnapshot[] {
  return read<ApprovalSnapshot[]>(KEYS.snapshots, []).filter(s => s.projectId === projectId);
}

export function createSnapshot(projectId: string, label: string, approvedBy: string, state: ProjectState): ApprovalSnapshot {
  const snapshots = read<ApprovalSnapshot[]>(KEYS.snapshots, []);
  const s: ApprovalSnapshot = { id: uid(), projectId, label, approvedBy, createdAt: Date.now(), state };
  snapshots.push(s);
  write(KEYS.snapshots, snapshots);
  return s;
}

export function getSnapshot(id: string): ApprovalSnapshot | null {
  return read<ApprovalSnapshot[]>(KEYS.snapshots, []).find(s => s.id === id) ?? null;
}

// ── Shareable preview (encoded URL) ─────────────────────────

export function encodePreviewLink(state: ProjectState): string {
  const json = JSON.stringify({ app: "navcms-preview", version: 1, state });
  const encoded = btoa(unescape(encodeURIComponent(json)));
  return `${typeof window !== "undefined" ? window.location.origin : ""}/?preview=${encoded}`;
}

export function decodePreviewLink(encoded: string): ProjectState | null {
  try {
    const json = decodeURIComponent(escape(atob(encoded)));
    const parsed = JSON.parse(json);
    if (parsed.app !== "navcms-preview") return null;
    return parsed.state;
  } catch {
    return null;
  }
}
