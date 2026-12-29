"use client"
import React, { useState, useRef, useEffect, useReducer } from "react";
import type { NavItem, AppearanceSettings } from "./navbar-editor/types";
import { NavbarPreview } from "./navbar-editor/navbar-preview";
import { CodePreviewSheet } from "./navbar-editor/code-preview-sheet";
import { historyReducer, initHistory, createInitialState, defaultAppearance, actions, historyActions, selectSelectedItem, canUndo, canRedo } from "./navbar-editor/store";
import { saveDraft, loadDraft } from "./navbar-editor/autosave";
import { downloadProject, importProjectFile } from "./navbar-editor/project-io";
import { TEMPLATES } from "./navbar-editor/templates";
import { stripIds } from "./navbar-editor/code-gen";
import { StructureNode } from "./navbar-editor/structure-node";
import { EditPanel } from "./navbar-editor/edit-panel";
import { useMediaQuery } from "./navbar-editor/use-media-query";
import { DesignSettingsPanel } from "./navbar-editor/design-settings-panel";
import { InspectorPanel } from "./navbar-editor/inspector-panel";
import { TemplatesPanel } from "./navbar-editor/templates-panel";
import { ProjectsPanel } from "./navbar-editor/projects-panel";
import type { TokenValue } from "@/lib/design-tokens";

export default function NavbarEditor() {
  const [history, dispatch] = useReducer(historyReducer, undefined, () => {
    const draft = loadDraft();
    return initHistory(draft ?? createInitialState(TEMPLATES.mega.items));
  });
  const state = history.present;
  const { items, appearance, selectedId, selectedTemplate, view, sidePanel, interactionMode, device } = state;
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(() => loadDraft() ? Date.now() : null);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveDraft(state);
      setLastSavedAt(Date.now());
    }, 500);
    return () => clearTimeout(timer);
  }, [state]);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [showCodeSheet, setShowCodeSheet] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [hamburgerOpen, setHamburgerOpen] = useState(false);
  const selectedItem = selectSelectedItem(state);

  const handleSelectItem = (id: string | null) => {
    dispatch(actions.selectItem(id));
    if (isMobile && id) setMobileNavOpen(false);
  };

  const addItemAt = (index: number) => {
    const newItem: NavItem = { id: Date.now().toString(), label: "New", href: "/new", type: "link" };
    dispatch(actions.addItem(newItem, index));
  };

  const handleAddItem = (label: string) => {
    const newItem: NavItem = { id: Date.now().toString(), label, href: `/${label.toLowerCase().replace(/\s+/g, "-")}`, type: "link" };
    dispatch(actions.addItem(newItem));
  };

  useEffect(() => {
    if (selectedId) {
      document.getElementById(`nav-row-${selectedId}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        if (e.shiftKey) dispatch(historyActions.redo());
        else dispatch(historyActions.undo());
      } else if ((e.metaKey || e.ctrlKey) && e.key === "y") {
        e.preventDefault();
        dispatch(historyActions.redo());
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const updateItemFull = (updated: NavItem) => {
    dispatch(actions.updateItem(updated));
  };
  const changeItemType = (id: string, newType: string) => {
    dispatch(actions.changeItemType(id, newType));
  };
  const { tokens, mappings } = state;
  const [colorSettings, setColorSettings] = useState<Record<string, TokenValue>>({});

  const setAppearanceField = <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) =>
    dispatch(actions.setAppearanceField(key, value));

  const isMobile = useMediaQuery("(max-width: 860px)");
  const [sidebarWidth, setSidebarWidth] = useState(280);
  const resizingSidebar = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startSidebarResize = (e: React.MouseEvent) => {
    e.preventDefault();
    resizingSidebar.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const onMove = (ev: MouseEvent) => {
      setSidebarWidth(Math.min(520, Math.max(200, ev.clientX)));
    };
    const onUp = () => {
      resizingSidebar.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const loadTemplate = (key: string) => {
    if (key === selectedTemplate) return;
    const currentItemsJson = JSON.stringify(stripIds(items));
    const templateItemsJson = JSON.stringify(stripIds(TEMPLATES[selectedTemplate].items));
    const appearanceChanged = JSON.stringify(appearance) !== JSON.stringify({ ...defaultAppearance });
    if ((currentItemsJson !== templateItemsJson || appearanceChanged) &&
        !window.confirm(`Switch to "${TEMPLATES[key].name}"? Your current changes will be replaced.`)) {
      return;
    }
    dispatch(actions.loadTemplate(key, TEMPLATES[key].items));
    setActiveMenu(null);
  };

  return (
    <div style={{
      fontFamily: "'Sora', 'DM Sans', system-ui, sans-serif",
      background: "#f4f4f8",
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
    }}>
      {/* Top Bar */}
      <div style={{
        background: "#1a1a2e",
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        rowGap: 8,
        padding: isMobile ? "10px 16px" : "0 24px",
        minHeight: 52,
        borderBottom: "1px solid #2d2d4e",
        flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {isMobile && (
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setHamburgerOpen(o => !o)}
                aria-label="Open menu"
                style={{ background: "#2d2d4e", border: "none", borderRadius: 6, color: "#fff", width: 32, height: 32, fontSize: 15, cursor: "pointer", lineHeight: 1 }}
              >
                ☰
              </button>
              {hamburgerOpen && (
                <div style={{ position: "absolute", top: 38, left: 0, background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, boxShadow: "0 8px 30px rgba(0,0,0,0.15)", zIndex: 80, minWidth: 150, padding: 6 }}>
                  {[["edit", "⊕ Items"], ["settings", "⚙ Settings"]].map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => { dispatch(actions.setSidePanel(id as "edit" | "settings")); setMobileNavOpen(true); setHamburgerOpen(false); }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        background: sidePanel === id ? "#f5f3ff" : "transparent",
                        border: "none",
                        borderRadius: 6,
                        padding: "8px 10px",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#1a1a2e",
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: "-0.3px" }}>
            nav<span style={{ color: "#818cf8" }}>cms</span>
          </span>
          {!isMobile && (
            <>
              <span style={{ color: "#4b5563", fontSize: 13 }}>/</span>
              <span style={{ color: "#a0a0c0", fontSize: 13 }}>Navbar Editor</span>
            </>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {lastSavedAt && (
            <span style={{ fontSize: 11, color: "#6b7280", marginRight: 4 }}>
              Saved {new Date(lastSavedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => downloadProject(state)}
            title="Export project as JSON"
            style={{
              background: "#2d2d4e",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            ⬇
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Import project from JSON"
            style={{
              background: "#2d2d4e",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            ⬆
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: "none" }}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const imported = await importProjectFile(file);
              if (imported) {
                dispatch(actions.hydrate(imported));
              } else {
                alert("Invalid project file. Expected a navcms JSON export with a matching version.");
              }
            }}
          />
          <button
            onClick={() => dispatch(historyActions.undo())}
            disabled={!canUndo(history)}
            title="Undo (Ctrl+Z)"
            style={{
              background: "#2d2d4e",
              color: canUndo(history) ? "#fff" : "#4b5563",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: canUndo(history) ? "pointer" : "default",
            }}
          >
            ↶
          </button>
          <button
            onClick={() => dispatch(historyActions.redo())}
            disabled={!canRedo(history)}
            title="Redo (Ctrl+Shift+Z)"
            style={{
              background: "#2d2d4e",
              color: canRedo(history) ? "#fff" : "#4b5563",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              fontSize: 14,
              cursor: canRedo(history) ? "pointer" : "default",
            }}
          >
            ↷
          </button>
          <button
            onClick={() => setShowCodeSheet(true)}
            style={{
              background: "#6366f1",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              padding: "6px 16px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              letterSpacing: "0.02em",
            }}
          >
            Export Code ↗
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div style={{ display: "flex", flex: 1, flexDirection: isMobile ? "column" : "row", overflow: isMobile ? "visible" : "hidden", position: "relative" }}>
        {/* Backdrop for the mobile nav drawer */}
        {isMobile && mobileNavOpen && (
          <div
            onClick={() => setMobileNavOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(15,15,30,0.4)", zIndex: 55 }}
          />
        )}

        {/* Left Sidebar — in-flow on desktop, overlay drawer on mobile */}
        <div style={{
          position: "relative",
          width: isMobile ? "100%" : sidebarWidth,
          maxHeight: isMobile ? "50vh" : "none",
          background: "#fff",
          borderRight: isMobile ? "none" : "1px solid #e5e7eb",
          borderBottom: isMobile ? "1px solid #e5e7eb" : "none",
          display: isMobile && !mobileNavOpen ? "none" : "flex",
          flexDirection: "column",
          flexShrink: 0,
          boxSizing: "border-box",
          ...(isMobile && mobileNavOpen ? {
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            width: "min(320px, 85vw)",
            maxHeight: "none",
            zIndex: 60,
            boxShadow: "8px 0 30px rgba(0,0,0,0.18)",
          } : {}),
        }}>
          {isMobile && mobileNavOpen && (
            <button
              onClick={() => setMobileNavOpen(false)}
              style={{
                alignSelf: "flex-end",
                margin: "10px 10px 0 0",
                background: "#f4f4f8",
                border: "none",
                borderRadius: 6,
                width: 28,
                height: 28,
                cursor: "pointer",
                color: "#6b7280",
                fontSize: 13,
                lineHeight: 1,
              }}
            >
              ✕
            </button>
          )}
          {/* Sidebar Tabs */}
          <div style={{
            display: "flex",
            borderBottom: "1px solid #e5e7eb",
          }}>
            {(["edit", "settings", "templates", "projects"] as const).map(panel => (
              <button
                key={panel}
                onClick={() => dispatch(actions.setSidePanel(panel))}
                style={{
                  flex: 1,
                  background: sidePanel === panel ? "#f5f3ff" : "transparent",
                  border: "none",
                  borderBottom: sidePanel === panel ? "2px solid #6366f1" : "2px solid transparent",
                  padding: "12px 0",
                  fontSize: 11,
                  fontWeight: 700,
                  color: sidePanel === panel ? "#6366f1" : "#9ca3af",
                  cursor: "pointer",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                {panel === "edit" ? "⊕ Items" : panel === "settings" ? "⚙ Settings" : panel === "templates" ? "▦ Templates" : "🗂 Projects"}
              </button>
            ))}
          </div>

          <div style={{ padding: 16, flex: 1, overflowY: "auto" }}>
            {sidePanel === "edit" ? (
              <>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                  Nav Items
                </div>
                <EditPanel
                  items={items}
                  selectedId={selectedId}
                  onSelectItem={handleSelectItem}
                  onAddItem={handleAddItem}
                  onRemoveItem={(id) => dispatch(actions.deleteItem(id))}
                  onReorderItems={(dragId, targetId, position) => dispatch(actions.reorderItems(dragId, targetId, position))}
                />
              </>
            ) : sidePanel === "templates" ? (
              <TemplatesPanel selectedTemplate={selectedTemplate} onSelect={loadTemplate} />
            ) : sidePanel === "projects" ? (
              <ProjectsPanel
                currentState={state}
                onLoadProject={(s) => dispatch(actions.hydrate(s))}
                onImportItems={(items) => dispatch(actions.setItems(items))}
                onImportTokens={(t) => dispatch(actions.setTokens(t))}
              />
            ) : (
              <DesignSettingsPanel
                appearance={appearance}
                onAppearanceField={setAppearanceField}
                onApplyTheme={(theme) => dispatch(actions.setAppearance({ ...appearance, ...theme }))}
                tokens={tokens}
                mappings={mappings}
                onMappingChange={(slot, value) => dispatch(actions.setMapping(slot, value))}
                onSetTokens={(t) => dispatch(actions.setTokens(t))}
                themeMode={state.themeMode}
                onThemeModeChange={(m) => dispatch(actions.setThemeMode(m))}
                customFonts={state.customFonts}
                onAddFont={(f) => dispatch(actions.addCustomFont(f))}
                onRemoveFont={(n) => dispatch(actions.removeCustomFont(n))}
                colorSettings={colorSettings}
                onColorSettingChange={(label, value) => setColorSettings(prev => ({ ...prev, [label]: value }))}
              />
            )}
          </div>
        </div>

        {/* Sidebar resize handle */}
        {!isMobile && (
          <div
            onMouseDown={startSidebarResize}
            onMouseEnter={e => { if (!resizingSidebar.current) e.currentTarget.style.background = "#c7c2f5" }}
            onMouseLeave={e => { if (!resizingSidebar.current) e.currentTarget.style.background = "transparent" }}
            style={{
              width: 6,
              flexShrink: 0,
              cursor: "col-resize",
              background: "transparent",
              transition: "background 0.15s",
            }}
          />
        )}

        {/* Main Canvas */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* View Toggle */}
          <div style={{
            background: "#fff",
            borderBottom: "1px solid #e5e7eb",
            padding: isMobile ? "10px 12px" : "10px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <div style={{
                background: "#f4f4f8",
                borderRadius: 8,
                padding: 3,
                display: "flex",
                gap: 2,
              }}>
                {(["preview", "structure"] as const).map(v => (
                  <button
                    key={v}
                    onClick={() => { dispatch(actions.setView(v)); setActiveMenu(null); }}
                    style={{
                      background: view === v ? "#fff" : "transparent",
                      border: "none",
                      borderRadius: 6,
                      padding: "6px 16px",
                      fontSize: 13,
                      fontWeight: 600,
                      color: view === v ? "#1a1a2e" : "#9ca3af",
                      cursor: "pointer",
                      boxShadow: view === v ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                    }}
                  >
                    {v === "preview" ? "🖼 Layout Preview" : "🗂 Structure Map"}
                  </button>
                ))}
              </div>

              {/* Edit / Preview mode toggle */}
              <div style={{ background: "#f4f4f8", borderRadius: 8, padding: 3, display: "flex", gap: 2, marginLeft: 6 }}>
                {([["edit", "✏️"], ["preview", "👁"]] as const).map(([m, icon]) => (
                  <button
                    key={m}
                    onClick={() => {
                      dispatch(actions.setInteractionMode(m));
                      if (m === "edit") setActiveMenu(null);
                    }}
                    title={m === "edit" ? "Edit mode — click a nav item to edit it" : "Preview mode — click a nav item to open its menu"}
                    style={{
                      background: interactionMode === m ? "#fff" : "transparent",
                      border: "none",
                      borderRadius: 6,
                      padding: "6px 10px",
                      fontSize: 13,
                      cursor: "pointer",
                      boxShadow: interactionMode === m ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                    }}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: 6 }}>
              {(["desktop", "tablet", "mobile"] as const).map(d => (
                <button
                  key={d}
                  title={d}
                  onClick={() => dispatch(actions.setDevice(d))}
                  style={{
                    background: device === d ? "#f5f3ff" : "transparent",
                    border: "1px solid",
                    borderColor: device === d ? "#c4b5fd" : "#e5e7eb",
                    borderRadius: 6,
                    padding: "5px 10px",
                    fontSize: 14,
                    cursor: "pointer",
                  }}
                >
                  {d === "desktop" ? "🖥" : d === "tablet" ? "📱" : "📲"}
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Area */}
          <div
            style={{ flex: 1, overflowY: "auto", padding: view === "preview" ? 0 : 24 }}
            onClick={() => { setActiveMenu(null); dispatch(actions.selectItem(null)); }}
          >
            {view === "preview" ? (
              <div onClick={e => e.stopPropagation()}>
                <div style={{
                  maxWidth: device === "tablet" ? 768 : device === "mobile" ? 390 : "none",
                  margin: device === "desktop" ? "0" : "0 auto",
                  ...(device !== "desktop" ? { border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" } : {}),
                }}>
                <NavbarPreview items={items} activeMenu={activeMenu} setActiveMenu={setActiveMenu} appearance={appearance} selectedId={selectedId} onSelectItem={handleSelectItem} onAddItemAt={addItemAt} interactionMode={interactionMode} device={device} tokens={tokens} mappings={mappings} />
                </div>
                <div style={{
                  padding: isMobile ? "24px 16px" : "48px 60px",
                  color: "#d1d5db",
                  fontSize: 13,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  minHeight: 300,
                }}>
                  <div style={{
                    width: 60,
                    height: 60,
                    borderRadius: 14,
                    background: "#f4f4f8",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 24,
                  }}>🧩</div>
                  <div style={{ fontWeight: 600, color: "#9ca3af" }}>Page content area</div>
                  <div style={{ color: "#d1d5db", fontSize: 12 }}>Click nav items above to preview menus</div>
                </div>
                {/* Page-context hero sections */}
                <div id="main-content" style={{ padding: isMobile ? "24px 16px" : "48px 60px", display: "flex", flexDirection: "column", gap: 32 }}>
                  <div style={{ borderRadius: 16, padding: isMobile ? "32px 20px" : "56px 48px", background: "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "#fff" }}>
                    <div style={{ fontSize: isMobile ? 24 : 36, fontWeight: 800, lineHeight: 1.15, maxWidth: 560 }}>Build faster with a smarter navigation system</div>
                    <div style={{ fontSize: 14, opacity: 0.85, marginTop: 12, maxWidth: 480 }}>Design, preview and export production-ready navbars in minutes.</div>
                    <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                      <span style={{ background: "#fff", color: "#6366f1", fontWeight: 700, fontSize: 13, borderRadius: 8, padding: "10px 20px" }}>Get started</span>
                      <span style={{ border: "1px solid rgba(255,255,255,0.5)", color: "#fff", fontWeight: 600, fontSize: 13, borderRadius: 8, padding: "10px 20px" }}>Live demo</span>
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: 16 }}>
                    {[["⚡", "Fast setup", "Import your design tokens and start editing immediately."], ["🎨", "On-brand", "Every colour and font follows your design system."], ["📦", "Export ready", "Copy production code with token references preserved."]].map(([icon, title, desc]) => (
                      <div key={title} style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 20, background: "#fff" }}>
                        <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "#1a1a2e", marginBottom: 4 }}>{title}</div>
                        <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>{desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4 }}>
                    Navigation Architecture
                  </div>
                  <div style={{ fontSize: 13, color: "#6b7280" }}>
                    {items.length} top-level items · {TEMPLATES[selectedTemplate].name}
                  </div>
                </div>

                <div style={{
                  background: "#fff",
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  padding: 16,
                  boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
                }}>
                  {items.map(item => (
                    <StructureNode key={item.id} item={item} depth={0} />
                  ))}
                </div>

                {/* Legend */}
                <div style={{
                  marginTop: 20,
                  display: "flex",
                  gap: 16,
                  flexWrap: "wrap",
                }}>
                  {[
                    { color: "#6b7280", label: "Simple Link" },
                    { color: "#8b5cf6", label: "Dropdown" },
                    { color: "#6366f1", label: "Mega Menu" },
                    { color: "#f59e0b", label: "CTA Button" },
                  ].map(item => (
                    <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#6b7280" }}>
                      <div style={{ width: 10, height: 10, borderRadius: 3, background: item.color }} />
                      {item.label}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right inspector — selected element properties */}
        {selectedItem && (
          <div
            style={{
              ...(isMobile
                ? { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, width: "100%", zIndex: 70, display: "flex", flexDirection: "column", overflow: "hidden" }
                : { width: 300, flexShrink: 0, borderLeft: "1px solid #e5e7eb", boxShadow: "-4px 0 20px rgba(0,0,0,0.04)" }),
              background: "#fff",
              overflowY: "auto",
            }}
          >
            <InspectorPanel
              item={selectedItem}
              onUpdate={updateItemFull}
              onChangeType={changeItemType}
              onDelete={(id) => dispatch(actions.deleteItem(id))}
              onClose={() => dispatch(actions.selectItem(null))}
            />
          </div>
        )}
      </div>

      <CodePreviewSheet
        open={showCodeSheet}
        onOpenChange={setShowCodeSheet}
        items={items}
        appearance={appearance}
        mappings={mappings}
      />
    </div>
  );
}