"use client";
import { useState } from "react";
import { X, Link2, Check, FolderOpen, MessageSquare, LayoutTemplate, Archive } from "lucide-react";
import type { ProjectState } from "./store";
import { EmptyState } from "./empty-state";
import { useToast } from "./toast";
import {
  listProjects, saveProject, deleteProject, duplicateProject,
  listVersions, saveVersion, listComments, addComment, toggleCommentResolved,
  listSectionTemplates, saveSectionTemplate, deleteSectionTemplate,
  getChecklist, toggleChecklistItem,
  listSnapshots, createSnapshot,
  encodePreviewLink,
} from "@/lib/agency-store";
import { importCmsJson } from "@/lib/cms-import";
import { parseFigmaTokens, parseFigmaVariables } from "@/lib/figma-tokens";
import { inputStyle } from "./settings-config";

export function ProjectsPanel({
  currentState,
  onLoadProject,
  onImportItems,
  onImportTokens,
}: {
  currentState: ProjectState;
  onLoadProject: (state: ProjectState) => void;
  onImportItems: (items: ProjectState["items"]) => void;
  onImportTokens: (tokens: import("@/lib/design-tokens").DesignTokens) => void;
}) {
  const [tab, setTab] = useState<"projects" | "versions" | "comments" | "templates" | "checklist" | "snapshots" | "import">("projects");
  const [cmsJson, setCmsJson] = useState("");
  const [figmaJson, setFigmaJson] = useState("");
  const [figmaFormat, setFigmaFormat] = useState<"tokens-plugin" | "variables-api">("tokens-plugin");
  const [projects, setProjects] = useState(listProjects());
  const [selectedId, setSelectedId] = useState<string | null>(projects[0]?.id ?? null);
  const [newName, setNewName] = useState("");
  const [newClient, setNewClient] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commentAuthor, setCommentAuthor] = useState("Client");
  const [snapshotLabel, setSnapshotLabel] = useState("");
  const [snapshotBy, setSnapshotBy] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  const refresh = () => setProjects(listProjects());

  const handleSaveCurrent = () => {
    if (!newName.trim()) return;
    const saved = saveProject({
      name: newName.trim(),
      client: newClient.trim() || "Unassigned",
      description: "",
      state: currentState,
      tags: [],
    });
    refresh();
    setSelectedId(saved.id);
    toast(`Project “${saved.name}” saved`, "success");
    setNewName("");
    setNewClient("");
  };

  const versions = selectedId ? listVersions(selectedId) : [];
  const comments = selectedId ? listComments(selectedId) : [];
  const templates = listSectionTemplates();
  const checklist = selectedId ? getChecklist(selectedId) : [];
  const snapshots = selectedId ? listSnapshots(selectedId) : [];

  return (
    <div>
      {/* Tab bar */}
      <div style={{ display: "flex", gap: 4, marginBottom: 14, flexWrap: "wrap" }}>
        {(["projects", "versions", "comments", "templates", "checklist", "snapshots", "import"] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: "5px 10px",
              fontSize: 11,
              fontWeight: 700,
              textTransform: "capitalize",
              border: "1px solid",
              borderColor: tab === t ? "#c7c2f5" : "#e5e7eb",
              borderRadius: 6,
              background: tab === t ? "#f5f3ff" : "#fff",
              color: tab === t ? "#6366f1" : "#6b7280",
              cursor: "pointer",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Projects tab */}
      {tab === "projects" && (
        <>
          <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Project name" style={{ ...inputStyle, flex: 1 }} />
            <input value={newClient} onChange={e => setNewClient(e.target.value)} placeholder="Client" style={{ ...inputStyle, flex: 1 }} />
            <button onClick={handleSaveCurrent} style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 7, padding: "0 14px", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
              Save current
            </button>
          </div>
          {projects.length === 0 && (
            <EmptyState
              icon={FolderOpen}
              title="No saved projects yet"
              description="Save the current navbar as a named client project using the fields above."
            />
          )}
          {projects.map(p => (
            <div key={p.id} onClick={() => setSelectedId(p.id)} style={{
              border: "1px solid", borderColor: selectedId === p.id ? "#6366f1" : "#e5e7eb",
              borderRadius: 10, padding: 10, marginBottom: 8, cursor: "pointer", background: selectedId === p.id ? "#f5f3ff" : "#fff",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: "#1a1a2e" }}>{p.name}</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#6366f1", background: "#eef2ff", padding: "2px 8px", borderRadius: 10 }}>{p.client}</span>
              </div>
              <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>
                {p.state.items.length} items · updated {new Date(p.updatedAt).toLocaleDateString()}
              </div>
              {selectedId === p.id && (
                <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                  <button onClick={e => { e.stopPropagation(); onLoadProject(p.state); }} style={{ flex: 1, fontSize: 11, fontWeight: 600, padding: "5px 8px", borderRadius: 6, border: "1px solid #c7c2f5", background: "#fff", color: "#6366f1", cursor: "pointer" }}>Load</button>
                  <button onClick={e => { e.stopPropagation(); duplicateProject(p.id); refresh(); toast(`Project “${p.name}” duplicated`, "success"); }} style={{ flex: 1, fontSize: 11, fontWeight: 600, padding: "5px 8px", borderRadius: 6, border: "1px solid #e5e7eb", background: "#fff", color: "#374151", cursor: "pointer" }}>Duplicate</button>
                  <button onClick={e => { e.stopPropagation(); deleteProject(p.id); refresh(); setSelectedId(null); toast(`Project “${p.name}” deleted`, "info"); }} aria-label={`Delete project ${p.name}`} style={{ fontSize: 11, fontWeight: 600, padding: "5px 8px", borderRadius: 6, border: "1px solid #fecaca", background: "#fff", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center" }}><X size={12} /></button>
                </div>
              )}
            </div>
          ))}
          <button
            onClick={() => { const url = encodePreviewLink(currentState); setShareUrl(url); }}
            style={{ width: "100%", marginTop: 8, padding: "8px 12px", fontSize: 12, fontWeight: 600, borderRadius: 8, border: "1px dashed #c7c2f5", background: "#f5f3ff", color: "#6366f1", cursor: "pointer" }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, justifyContent: "center" }}><Link2 size={13} /> Generate shareable preview link</span>
          </button>
          {shareUrl && (
            <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
              <input value={shareUrl} readOnly style={{ ...inputStyle, flex: 1, fontSize: 11, fontFamily: "monospace" }} onFocus={e => e.target.select()} />
              <button onClick={() => { navigator.clipboard.writeText(shareUrl); setCopied(true); toast("Share link copied to clipboard", "success"); setTimeout(() => setCopied(false), 2000); }} style={{ fontSize: 11, fontWeight: 600, padding: "0 10px", borderRadius: 6, border: "1px solid #c7c2f5", background: "#fff", color: "#6366f1", cursor: "pointer" }}>
                {copied ? <Check size={12} style={{ display: "block" }} /> : "Copy"}
              </button>
            </div>
          )}
        </>
      )}

      {/* Versions tab */}
      {tab === "versions" && (
        <>
          <button
            onClick={() => { if (selectedId) { saveVersion(selectedId, currentState, `v${versions.length + 1}`); refresh(); toast(`Version v${versions.length + 1} saved`, "success"); } }}
            style={{ width: "100%", marginBottom: 10, padding: "8px 12px", fontSize: 12, fontWeight: 600, borderRadius: 8, border: "1px dashed #6366f1", background: "#f5f3ff", color: "#6366f1", cursor: "pointer" }}
          >
            + Save version snapshot of current state
          </button>
          {!selectedId && <div style={{ fontSize: 13, color: "#9ca3af" }}>Select a project first.</div>}
          {versions.map(v => (
            <div key={v.version} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", border: "1px solid #e5e7eb", borderRadius: 8, marginBottom: 6 }}>
              <span style={{ fontWeight: 700, fontSize: 12, color: "#1a1a2e" }}>v{v.version}</span>
              <span style={{ fontSize: 11, color: "#9ca3af", flex: 1 }}>{v.label} · {new Date(v.createdAt).toLocaleString()}</span>
              <button onClick={() => onLoadProject(v.state)} style={{ fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 6, border: "1px solid #c7c2f5", background: "#fff", color: "#6366f1", cursor: "pointer" }}>Restore</button>
            </div>
          ))}
        </>
      )}

      {/* Comments tab */}
      {tab === "comments" && (
        <>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <input value={commentAuthor} onChange={e => setCommentAuthor(e.target.value)} placeholder="Author" style={{ ...inputStyle, width: 90 }} />
            <input value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Add review comment..." style={{ ...inputStyle, flex: 1 }} onKeyDown={e => e.key === "Enter" && commentText.trim() && selectedId && (addComment(selectedId, commentAuthor, commentText), setCommentText(""), refresh())} />
            <button onClick={() => { if (commentText.trim() && selectedId) { addComment(selectedId, commentAuthor, commentText); setCommentText(""); refresh(); } }} style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 7, padding: "0 12px", fontWeight: 600, cursor: "pointer" }}>+</button>
          </div>
          {comments.map(c => (
            <div key={c.id} style={{ padding: "8px 10px", border: "1px solid", borderColor: c.resolved ? "#bbf7d0" : "#e5e7eb", borderRadius: 8, marginBottom: 6, background: c.resolved ? "#f0fdf4" : "#fff" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#6366f1" }}>{c.author} · {new Date(c.createdAt).toLocaleString()}</div>
              <div style={{ fontSize: 13, color: "#374151", marginTop: 2 }}>{c.text}</div>
              <button onClick={() => { toggleCommentResolved(c.id); refresh(); }} style={{ marginTop: 4, fontSize: 11, fontWeight: 600, border: "none", background: "none", color: c.resolved ? "#16a34a" : "#9ca3af", cursor: "pointer" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>{c.resolved && <Check size={11} />} {c.resolved ? "Resolved" : "Mark resolved"}</span>
              </button>
            </div>
          ))}
          {comments.length === 0 && (
            <EmptyState icon={MessageSquare} title="No comments yet" description="Add review comments to gather client feedback on this project." />
          )}
        </>
      )}

      {/* Templates tab */}
      {tab === "templates" && (
        <>
          <button
            onClick={() => { saveSectionTemplate("Current nav items", "Saved from current editor state", currentState.items); refresh(); toast("Section template saved", "success"); }}
            style={{ width: "100%", marginBottom: 10, padding: "8px 12px", fontSize: 12, fontWeight: 600, borderRadius: 8, border: "1px dashed #6366f1", background: "#f5f3ff", color: "#6366f1", cursor: "pointer" }}
          >
            + Save current items as section template
          </button>
          {templates.map(t => (
            <div key={t.id} style={{ padding: "8px 10px", border: "1px solid #e5e7eb", borderRadius: 8, marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: "#1a1a2e" }}>{t.name}</span>
                <span style={{ fontSize: 11, color: "#9ca3af" }}>{t.items.length} items</span>
                <button onClick={() => { deleteSectionTemplate(t.id); refresh(); toast(`Template “${t.name}” deleted`, "info"); }} aria-label={`Delete template ${t.name}`} style={{ border: "none", background: "none", color: "#fca5a5", cursor: "pointer", display: "flex", alignItems: "center", padding: 0 }}><X size={12} /></button>
              </div>
              <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{t.description}</div>
            </div>
          ))}
          {templates.length === 0 && (
            <EmptyState icon={LayoutTemplate} title="No section templates saved" description="Save the current nav items as a reusable section template." />
          )}
        </>
      )}

      {/* Checklist tab */}
      {tab === "checklist" && (
        <>
          {!selectedId && <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 10 }}>Select a project to track its delivery checklist.</div>}
          {checklist.map(item => (
            <label key={item.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", border: "1px solid", borderColor: item.done ? "#bbf7d0" : "#e5e7eb", borderRadius: 8, marginBottom: 6, cursor: "pointer", background: item.done ? "#f0fdf4" : "#fff" }}>
              <input type="checkbox" checked={item.done} onChange={() => selectedId && toggleChecklistItem(selectedId, item.id)} style={{ accentColor: "#6366f1", width: 16, height: 16 }} />
              <span style={{ fontSize: 13, color: item.done ? "#16a34a" : "#374151", textDecoration: item.done ? "line-through" : "none" }}>{item.label}</span>
            </label>
          ))}
          {selectedId && <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>{checklist.filter(i => i.done).length} of {checklist.length} complete</div>}
        </>
      )}

      {/* Snapshots tab */}
      {tab === "snapshots" && (
        <>
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <input value={snapshotLabel} onChange={e => setSnapshotLabel(e.target.value)} placeholder="Approval label" style={{ ...inputStyle, flex: 1 }} />
            <input value={snapshotBy} onChange={e => setSnapshotBy(e.target.value)} placeholder="Approved by" style={{ ...inputStyle, flex: 1 }} />
            <button
              onClick={() => { if (selectedId && snapshotLabel.trim()) { createSnapshot(selectedId, snapshotLabel.trim(), snapshotBy.trim() || "Client", currentState); setSnapshotLabel(""); setSnapshotBy(""); refresh(); toast(`Snapshot “${snapshotLabel.trim()}” captured`, "success"); } }}
              style={{ background: "#6366f1", color: "#fff", border: "none", borderRadius: 7, padding: "0 14px", fontWeight: 600, fontSize: 13, cursor: "pointer" }}
            >
              Capture
            </button>
          </div>
          {snapshots.map(s => (
            <div key={s.id} style={{ padding: "8px 10px", border: "1px solid #bbf7d0", borderRadius: 8, marginBottom: 6, background: "#f0fdf4" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: "#16a34a", display: "flex", alignItems: "center", gap: 4 }}><Check size={13} /> {s.label}</span>
                <span style={{ fontSize: 11, color: "#9ca3af", marginLeft: "auto" }}>{s.approvedBy} · {new Date(s.createdAt).toLocaleString()}</span>
              </div>
              <button onClick={() => onLoadProject(s.state)} style={{ marginTop: 6, fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 6, border: "1px solid #86efac", background: "#fff", color: "#16a34a", cursor: "pointer" }}>View snapshot</button>
            </div>
          ))}
          {snapshots.length === 0 && (
            <EmptyState icon={Archive} title="No approval snapshots yet" description="Capture an approval snapshot to record client sign-off on a design." />
          )}
        </>
      )}

      {/* Import tab — CMS + Figma */}
      {tab === "import" && (
        <>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", marginBottom: 4 }}>Import navigation from CMS</div>
          <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 8 }}>Auto-detects WordPress, Contentful, Strapi, Sanity or generic JSON.</div>
          <textarea
            value={cmsJson}
            onChange={e => setCmsJson(e.target.value)}
            placeholder='{ "items": [{ "title": "Home", "url": "/" }] }'
            rows={5}
            style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1px solid #e5e7eb", borderRadius: 8, fontFamily: "monospace", fontSize: 11, resize: "vertical" }}
          />
          <button
            onClick={() => {
              try {
                const { items, adapter } = importCmsJson(cmsJson);
                onImportItems(items);
                toast(`Imported ${items.length} items via ${adapter} adapter`, "success");
              } catch (e) {
                toast(e instanceof Error ? e.message : "Parse error", "error");
              }
            }}
            disabled={!cmsJson.trim()}
            style={{ width: "100%", marginTop: 6, padding: "8px 12px", background: cmsJson.trim() ? "#6366f1" : "#e5e7eb", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: cmsJson.trim() ? "pointer" : "default" }}
          >
            Import from CMS
          </button>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#1a1a2e", margin: "20px 0 4px" }}>Import Figma design tokens</div>
          <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
            {(["tokens-plugin", "variables-api"] as const).map(f => (
              <button key={f} onClick={() => setFigmaFormat(f)} style={{ fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 6, border: "1px solid", borderColor: figmaFormat === f ? "#6366f1" : "#e5e7eb", background: figmaFormat === f ? "#f5f3ff" : "#fff", color: figmaFormat === f ? "#6366f1" : "#6b7280", cursor: "pointer" }}>
                {f === "tokens-plugin" ? "Tokens plugin" : "Variables API"}
              </button>
            ))}
          </div>
          <textarea
            value={figmaJson}
            onChange={e => setFigmaJson(e.target.value)}
            placeholder='{ "brand": { "value": "#6366f1", "type": "color" } }'
            rows={5}
            style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1px solid #e5e7eb", borderRadius: 8, fontFamily: "monospace", fontSize: 11, resize: "vertical" }}
          />
          <button
            onClick={() => {
              try {
                const tokens = figmaFormat === "tokens-plugin" ? parseFigmaTokens(figmaJson) : parseFigmaVariables(figmaJson);
                onImportTokens(tokens);
                toast(`Imported ${Object.keys(tokens.colors).length} colour tokens from Figma`, "success");
              } catch (e) {
                toast(e instanceof Error ? e.message : "Parse error", "error");
              }
            }}
            disabled={!figmaJson.trim()}
            style={{ width: "100%", marginTop: 6, padding: "8px 12px", background: figmaJson.trim() ? "#6366f1" : "#e5e7eb", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: figmaJson.trim() ? "pointer" : "default" }}
          >
            Import from Figma
          </button>
        </>
      )}
    </div>
  );
}
