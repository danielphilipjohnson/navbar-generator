import { describe, it, expect, beforeEach } from "vitest";
import {
  listProjects, saveProject, getProject, deleteProject, duplicateProject,
  listVersions, saveVersion, getVersion,
  listComments, addComment, toggleCommentResolved,
  listSectionTemplates, saveSectionTemplate, deleteSectionTemplate,
  getChecklist, toggleChecklistItem,
  listSnapshots, createSnapshot, getSnapshot,
  encodePreviewLink, decodePreviewLink,
} from "./agency-store";
import { createInitialState } from "@/components/navbar-editor/store";

const state = () => createInitialState([{ id: "1", label: "Home", href: "/", type: "link" }]);

describe("agency-store: projects", () => {
  beforeEach(() => localStorage.clear());

  it("saves, lists, gets and deletes projects", () => {
    const p = saveProject({ name: "Acme Nav", client: "Acme", description: "", state: state(), tags: [] });
    expect(listProjects()).toHaveLength(1);
    expect(getProject(p.id)?.name).toBe("Acme Nav");
    deleteProject(p.id);
    expect(listProjects()).toHaveLength(0);
  });

  it("duplicates a project with a copy suffix", () => {
    const p = saveProject({ name: "Original", client: "C", description: "", state: state(), tags: [] });
    const dup = duplicateProject(p.id);
    expect(dup?.name).toBe("Original (copy)");
    expect(listProjects()).toHaveLength(2);
  });

  it("updates an existing project", () => {
    const p = saveProject({ name: "V1", client: "C", description: "", state: state(), tags: [] });
    saveProject({ id: p.id, name: "V2", client: "C", description: "", state: state(), tags: [] });
    expect(getProject(p.id)?.name).toBe("V2");
    expect(listProjects()).toHaveLength(1);
  });
});

describe("agency-store: versions", () => {
  beforeEach(() => localStorage.clear());

  it("saves and lists versions with incrementing numbers", () => {
    const p = saveProject({ name: "P", client: "C", description: "", state: state(), tags: [] });
    saveVersion(p.id, state(), "initial");
    saveVersion(p.id, state(), "second");
    const vs = listVersions(p.id);
    expect(vs).toHaveLength(2);
    expect(vs[1].version).toBe(2);
    expect(getVersion(p.id, 1)?.label).toBe("initial");
  });
});

describe("agency-store: comments", () => {
  beforeEach(() => localStorage.clear());

  it("adds, lists and resolves comments", () => {
    const p = saveProject({ name: "P", client: "C", description: "", state: state(), tags: [] });
    const c = addComment(p.id, "Client", "Looks good");
    expect(listComments(p.id)).toHaveLength(1);
    toggleCommentResolved(c.id);
    expect(listComments(p.id)[0].resolved).toBe(true);
  });
});

describe("agency-store: templates, checklist, snapshots", () => {
  beforeEach(() => localStorage.clear());

  it("saves and deletes section templates", () => {
    const t = saveSectionTemplate("Mega block", "desc", state().items);
    expect(listSectionTemplates()).toHaveLength(1);
    deleteSectionTemplate(t.id);
    expect(listSectionTemplates()).toHaveLength(0);
  });

  it("creates default checklist and toggles items", () => {
    const p = saveProject({ name: "P", client: "C", description: "", state: state(), tags: [] });
    const cl = getChecklist(p.id);
    expect(cl.length).toBeGreaterThan(0);
    expect(cl.every(i => !i.done)).toBe(true);
    toggleChecklistItem(p.id, cl[0].id);
    expect(getChecklist(p.id)[0].done).toBe(true);
  });

  it("creates and retrieves approval snapshots", () => {
    const p = saveProject({ name: "P", client: "C", description: "", state: state(), tags: [] });
    const s = createSnapshot(p.id, "Approved v1", "Client", state());
    expect(listSnapshots(p.id)).toHaveLength(1);
    expect(getSnapshot(s.id)?.approvedBy).toBe("Client");
  });
});

describe("agency-store: shareable preview link", () => {
  it("encodes and decodes a preview link round-trip", () => {
    const s = state();
    const url = encodePreviewLink(s);
    const encoded = url.split("?preview=")[1];
    const decoded = decodePreviewLink(encoded);
    expect(decoded?.items).toHaveLength(1);
    expect(decoded?.items[0].label).toBe("Home");
  });

  it("rejects invalid preview data", () => {
    expect(decodePreviewLink("garbage!!!")).toBeNull();
  });
});
