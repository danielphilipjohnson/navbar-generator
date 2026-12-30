"use client"
import React, { useState, useRef, useEffect, useReducer, useCallback } from "react";
import {
  Menu, X, Download, Upload, Undo2, Redo2, ArrowUpRight, ListPlus, Settings,
  LayoutTemplate, FolderOpen, PanelTop, ListTree, Pencil, Eye, Monitor, Tablet,
  Smartphone, Puzzle, Zap, Palette, Package, Search, ZoomIn, ZoomOut, Maximize2,
  Minimize2, PanelRightOpen, Copy, ClipboardPaste, Layers2, Trash2, Link2,
  Columns3, FileCode, Plus, Target, MousePointerClick, type LucideIcon,
} from "lucide-react";
import type { NavItem, AppearanceSettings, SubSelection, SelectOptions } from "./navbar-editor/types";
import { NavbarPreview } from "./navbar-editor/navbar-preview";
import { CodePreviewSheet } from "./navbar-editor/code-preview-sheet";
import { historyReducer, initHistory, createInitialState, defaultAppearance, actions, historyActions, selectSelectedItem, selectSelectedItems, selectBreadcrumbs, canUndo, canRedo } from "./navbar-editor/store";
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
import { ContextMenu, type ContextMenuEntry } from "./navbar-editor/context-menu";
import { CommandPalette, type PaletteCommand } from "./navbar-editor/command-palette";
import { Tooltip } from "./navbar-editor/tooltip";
import { EmptyState } from "./navbar-editor/empty-state";
import { ToastContext, ToastViewport, makeToast, type ToastItem, type ToastKind } from "./navbar-editor/toast";
import {
  deepCopyItem, duplicateSub, deleteSub, copySub, pasteSub, pasteItem,
  subLabel, canPasteAt, filterItemsByQuery, type ClipboardData,
} from "./navbar-editor/operations";
import type { TokenValue } from "@/lib/design-tokens";

const SIDE_TABS: { id: "edit" | "settings" | "templates" | "projects"; label: string; icon: LucideIcon }[] = [
  { id: "edit", label: "Items", icon: ListPlus },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "projects", label: "Projects", icon: FolderOpen },
];

export default function NavbarEditor() {
  const [history, dispatch] = useReducer(historyReducer, undefined, () => {
    const draft = loadDraft();
    return initHistory(draft ?? createInitialState(TEMPLATES.mega.items));
  });
  const state = history.present;
  const { items, appearance, selectedId, selectedIds, selectedSub, selectedTemplate, view, sidePanel, interactionMode, device } = state;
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
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; itemId: string; sub: SubSelection | null } | null>(null);
  const [inspectorCollapsed, setInspectorCollapsed] = useState(false);
  const [inspectorWidth, setInspectorWidth] = useState(300);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [clipboard, setClipboard] = useState<ClipboardData | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const selectedItem = selectSelectedItem(state);
  const selectedItems = selectSelectedItems(state);
  const crumbs = selectBreadcrumbs(state);

  const pushToast = useCallback((message: string, kind: ToastKind = "info") => {
    const toast = makeToast(message, kind);
    setToasts(prev => [...prev.slice(-3), toast]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== toast.id)), 4000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const handleSelectItem = (id: string | null, sub: SubSelection | null = null, opts?: SelectOptions) => {
    dispatch(actions.selectItem(id, sub, opts));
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

  const getItem = useCallback((id: string) => state.items.find(i => i.id === id), [state.items]);

  const runDuplicate = useCallback((itemId: string, sub: SubSelection | null) => {
    const item = getItem(itemId);
    if (!item) return;
    if (!sub) {
      const index = state.items.findIndex(i => i.id === itemId);
      if (index === -1) return;
      dispatch(actions.addItem(deepCopyItem(item), index + 1));
      pushToast(`Duplicated “${item.label}”`, "success");
      return;
    }
    const result = duplicateSub(item, sub);
    if (result) {
      dispatch(actions.updateItem(result.item));
      dispatch(actions.selectItem(itemId, result.select));
      pushToast(`Duplicated “${subLabel(item, sub)}”`, "success");
    }
  }, [getItem, state.items, pushToast]);

  const runCopy = useCallback((itemId: string, sub: SubSelection | null) => {
    const item = getItem(itemId);
    if (!item) return;
    const data = copySub(item, sub);
    if (data) {
      setClipboard(data);
      pushToast(`Copied “${subLabel(item, sub)}”`, "success");
    }
  }, [getItem, pushToast]);

  const runPaste = useCallback((itemId: string | null, sub: SubSelection | null) => {
    const data = clipboard;
    if (!data) return;
    if (data.kind === "item") {
      const result = pasteItem(state.items, data, itemId ?? state.selectedId);
      if (result) {
        dispatch(actions.setItems(result.items));
        dispatch(actions.selectItem(result.newId));
        pushToast(`Pasted “${data.item?.label ?? "item"}”`, "success");
      }
      return;
    }
    const targetId = itemId ?? state.selectedId;
    const item = targetId ? getItem(targetId) : null;
    if (!item) return;
    const result = pasteSub(item, sub, data);
    if (result) {
      dispatch(actions.updateItem(result.item));
      dispatch(actions.selectItem(item.id, result.select));
      pushToast(`Pasted “${subLabel(result.item, result.select)}”`, "success");
    }
  }, [clipboard, getItem, state.items, state.selectedId, pushToast]);

  const runDelete = useCallback((itemId: string, sub: SubSelection | null) => {
    const item = getItem(itemId);
    if (!item) return;
    if (!sub) {
      dispatch(actions.deleteItem(itemId));
      pushToast(`Deleted “${item.label}”`, "info");
      return;
    }
    const result = deleteSub(item, sub);
    if (result) {
      dispatch(actions.updateItem(result.item));
      dispatch(actions.selectItem(itemId, result.select));
      pushToast(`Deleted “${subLabel(item, sub)}”`, "info");
    }
  }, [getItem, pushToast]);

  const bulkDelete = useCallback(() => {
    const ids = new Set(state.selectedIds);
    if (ids.size === 0) return;
    dispatch(actions.setItems(state.items.filter(i => !ids.has(i.id))));
    dispatch(actions.selectItem(null));
    pushToast(`Deleted ${ids.size} items`, "info");
  }, [state.items, state.selectedIds, pushToast]);

  const bulkDuplicate = useCallback(() => {
    const ids = new Set(state.selectedIds);
    if (ids.size === 0) return;
    const copies: NavItem[] = [];
    const next = state.items.flatMap(i => {
      if (!ids.has(i.id)) return [i];
      const copy = deepCopyItem(i);
      copies.push(copy);
      return [i, copy];
    });
    dispatch(actions.setItems(next));
    dispatch(actions.setSelection(copies.map(c => c.id)));
    pushToast(`Duplicated ${copies.length} items`, "success");
  }, [state.items, state.selectedIds, pushToast]);

  const bulkToggleCta = useCallback(() => {
    const ids = new Set(state.selectedIds);
    const links = state.items.filter(i => ids.has(i.id) && i.type === "link");
    if (links.length === 0) return;
    const next = !links.every(i => i.isCta);
    dispatch(actions.setItems(state.items.map(i => (ids.has(i.id) && i.type === "link" ? { ...i, isCta: next } : i) as NavItem)));
    pushToast(next ? `Made ${links.length} items CTA buttons` : `Removed CTA from ${links.length} items`, "success");
  }, [state.items, state.selectedIds, pushToast]);

  const bulkSetVisibility = useCallback((key: "visibleOnMobile" | "visibleOnTablet") => {
    const ids = new Set(state.selectedIds);
    const targets = state.items.filter(i => ids.has(i.id));
    if (targets.length === 0) return;
    const next = !targets.every(i => i[key] !== false);
    dispatch(actions.setItems(state.items.map(i => (ids.has(i.id) ? { ...i, [key]: next } : i) as NavItem)));
    pushToast(`${next ? "Showed" : "Hid"} ${targets.length} items on ${key === "visibleOnMobile" ? "mobile" : "tablet"}`, "success");
  }, [state.items, state.selectedIds, pushToast]);

  const openContextMenu = (e: React.MouseEvent, itemId: string, sub: SubSelection | null) => {
    dispatch(actions.selectItem(itemId, sub));
    setContextMenu({ x: e.clientX, y: e.clientY, itemId, sub });
  };

  useEffect(() => {
    if (selectedId) {
      document.getElementById(`nav-row-${selectedId}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedId]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "k") {
        e.preventDefault();
        setPaletteOpen(o => !o);
        return;
      }
      if (e.key === "Escape") {
        setContextMenu(null);
        setPaletteOpen(false);
        setFullscreen(false);
        setHamburgerOpen(false);
        setMobileNavOpen(false);
        if (!typing && (state.selectedId || state.selectedIds.length > 0)) dispatch(actions.selectItem(null));
        return;
      }
      if (typing) return;
      if (mod && key === "a") {
        e.preventDefault();
        dispatch(actions.setSelection(state.items.map(i => i.id)));
      } else if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) dispatch(historyActions.redo());
        else dispatch(historyActions.undo());
      } else if (mod && key === "y") {
        e.preventDefault();
        dispatch(historyActions.redo());
      } else if (mod && key === "d") {
        e.preventDefault();
        if (state.selectedId) runDuplicate(state.selectedId, state.selectedSub);
      } else if (mod && key === "c") {
        if (state.selectedId) {
          e.preventDefault();
          runCopy(state.selectedId, state.selectedSub);
        }
      } else if (mod && key === "v") {
        if (clipboard) {
          e.preventDefault();
          runPaste(state.selectedId, state.selectedSub);
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (state.selectedId) {
          e.preventDefault();
          runDelete(state.selectedId, state.selectedSub);
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [state, fullscreen, clipboard, runDuplicate, runCopy, runPaste, runDelete]);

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

  useEffect(() => {
    if (!isMobile || !mobileNavOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMobile, mobileNavOpen]);

  const [sidebarWidth, setSidebarWidth] = useState(280);
  const resizingSidebar = useRef(false);
  const resizingInspector = useRef(false);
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

  const startInspectorResize = (e: React.MouseEvent) => {
    e.preventDefault();
    resizingInspector.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    const onMove = (ev: MouseEvent) => {
      setInspectorWidth(Math.min(560, Math.max(240, window.innerWidth - ev.clientX)));
    };
    const onUp = () => {
      resizingInspector.current = false;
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
    pushToast(`Switched to “${TEMPLATES[key].name}” template`, "success");
  };

  const contextEntries: ContextMenuEntry[] = (() => {
    if (!contextMenu) return [];
    const item = getItem(contextMenu.itemId);
    if (!item) return [];
    const sub = contextMenu.sub;
    const label = subLabel(item, sub);
    const kindLabel = !sub ? "item" : sub.kind === "column" ? "column" : sub.kind === "grid-item" ? "grid item" : "link";
    const pasteEnabled = sub === null
      ? !!clipboard && (clipboard.kind === "item" || canPasteAt(item, null, clipboard))
      : canPasteAt(item, sub, clipboard);
    return [
      { label: `Edit “${label}”`, icon: Pencil, run: () => handleSelectItem(item.id, sub) },
      { label: `Duplicate ${kindLabel}`, icon: Layers2, hint: "Ctrl+D", run: () => runDuplicate(item.id, sub) },
      { label: `Copy ${kindLabel}`, icon: Copy, hint: "Ctrl+C", run: () => runCopy(item.id, sub) },
      { label: "Paste", icon: ClipboardPaste, hint: "Ctrl+V", disabled: !pasteEnabled, run: () => runPaste(item.id, sub) },
      { label: `Delete ${kindLabel}`, icon: Trash2, hint: "Del", danger: true, run: () => runDelete(item.id, sub) },
    ];
  })();

  const paletteCommands: PaletteCommand[] = [
    { id: "add-item", label: "Add nav item", group: "Actions", icon: Plus, run: () => handleAddItem("New") },
    { id: "undo", label: "Undo", group: "Actions", icon: Undo2, hint: "Ctrl+Z", run: () => dispatch(historyActions.undo()) },
    { id: "redo", label: "Redo", group: "Actions", icon: Redo2, hint: "Ctrl+Shift+Z", run: () => dispatch(historyActions.redo()) },
    { id: "duplicate", label: "Duplicate selection", group: "Actions", icon: Layers2, hint: "Ctrl+D", run: () => { if (selectedId) runDuplicate(selectedId, selectedSub); } },
    { id: "copy", label: "Copy selection", group: "Actions", icon: Copy, hint: "Ctrl+C", run: () => { if (selectedId) runCopy(selectedId, selectedSub); } },
    { id: "paste", label: "Paste", group: "Actions", icon: ClipboardPaste, hint: "Ctrl+V", run: () => runPaste(selectedId, selectedSub) },
    { id: "delete", label: "Delete selection", group: "Actions", icon: Trash2, hint: "Del", run: () => { if (selectedId) runDelete(selectedId, selectedSub); } },
    { id: "clear-selection", label: "Clear selection", group: "Actions", icon: X, run: () => dispatch(actions.selectItem(null)) },
    { id: "export-code", label: "Export code", group: "Actions", icon: FileCode, run: () => setShowCodeSheet(true) },
    { id: "download", label: "Download project JSON", group: "Actions", icon: Download, run: () => downloadProject(state) },
    { id: "import", label: "Import project JSON", group: "Actions", icon: Upload, run: () => fileInputRef.current?.click() },
    { id: "view-preview", label: "Switch to layout preview", group: "View", icon: PanelTop, run: () => dispatch(actions.setView("preview")) },
    { id: "view-structure", label: "Switch to structure map", group: "View", icon: ListTree, run: () => dispatch(actions.setView("structure")) },
    { id: "mode-edit", label: "Edit mode", group: "View", icon: Pencil, run: () => dispatch(actions.setInteractionMode("edit")) },
    { id: "mode-preview", label: "Preview mode", group: "View", icon: Eye, run: () => dispatch(actions.setInteractionMode("preview")) },
    { id: "device-desktop", label: "Desktop device", group: "View", icon: Monitor, run: () => dispatch(actions.setDevice("desktop")) },
    { id: "device-tablet", label: "Tablet device", group: "View", icon: Tablet, run: () => dispatch(actions.setDevice("tablet")) },
    { id: "device-mobile", label: "Mobile device", group: "View", icon: Smartphone, run: () => dispatch(actions.setDevice("mobile")) },
    { id: "zoom-in", label: "Zoom in", group: "View", icon: ZoomIn, run: () => setZoom(z => Math.min(2, +(z + 0.1).toFixed(2))) },
    { id: "zoom-out", label: "Zoom out", group: "View", icon: ZoomOut, run: () => setZoom(z => Math.max(0.5, +(z - 0.1).toFixed(2))) },
    { id: "zoom-reset", label: "Reset zoom to 100%", group: "View", icon: Search, run: () => setZoom(1) },
    { id: "fullscreen", label: fullscreen ? "Exit fullscreen preview" : "Fullscreen preview", group: "View", icon: fullscreen ? Minimize2 : Maximize2, run: () => setFullscreen(f => !f) },
    { id: "toggle-inspector", label: inspectorCollapsed ? "Expand inspector" : "Collapse inspector", group: "View", icon: PanelRightOpen, run: () => setInspectorCollapsed(c => !c) },
    ...SIDE_TABS.map(t => ({
      id: `panel-${t.id}`,
      label: `Open ${t.label} panel`,
      group: "Panels",
      icon: t.icon,
      run: () => dispatch(actions.setSidePanel(t.id)),
    })),
    ...items.map(item => ({
      id: `item-${item.id}`,
      label: item.label,
      group: "Nav items",
      icon: Link2,
      hint: item.type,
      run: () => {
        handleSelectItem(item.id);
        if (item.type !== "link") setActiveMenu(item.id);
      },
    })),
    ...items.flatMap(item => {
      if (item.type === "dropdown") {
        return item.children.map(c => ({
          id: `child-${item.id}-${c.id}`,
          label: c.label,
          group: `${item.label} links`,
          icon: Link2,
          run: () => { handleSelectItem(item.id, { kind: "child", childId: c.id }); setActiveMenu(item.id); },
        }));
      }
      if (item.type === "mega") {
        return item.columns.flatMap((col, ci) => [
          {
            id: `col-${item.id}-${ci}`,
            label: col.heading || "Column",
            group: `${item.label} columns`,
            icon: Columns3,
            run: () => { handleSelectItem(item.id, { kind: "column", columnIndex: ci }); setActiveMenu(item.id); },
          },
          ...col.links.map((l, li) => ({
            id: `link-${item.id}-${ci}-${li}`,
            label: l.label,
            group: `${item.label} links`,
            icon: Link2,
            run: () => { handleSelectItem(item.id, { kind: "link", columnIndex: ci, linkIndex: li }); setActiveMenu(item.id); },
          })),
        ]);
      }
      return [];
    }),
  ];

  const visibleStructureItems = filterItemsByQuery(items, searchQuery);
  const activeSideTab = SIDE_TABS.find(tab => tab.id === sidePanel) ?? SIDE_TABS[0];

  return (
    <ToastContext.Provider value={pushToast}>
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
                aria-expanded={hamburgerOpen}
                aria-controls="mobile-panel-menu"
                style={{ background: "#2d2d4e", border: "none", borderRadius: 8, color: "#fff", width: 44, height: 44, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <Menu size={18} />
              </button>
              {hamburgerOpen && (
                <div
                  id="mobile-panel-menu"
                  role="group"
                  aria-label="Editor panels"
                  style={{ position: "absolute", top: 44, left: 0, background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, boxShadow: "0 8px 30px rgba(0,0,0,0.15)", zIndex: 80, width: "min(280px, calc(100vw - 32px))", maxHeight: "calc(100dvh - 80px)", overflowY: "auto", padding: 8 }}
                >
                  {SIDE_TABS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => { dispatch(actions.setSidePanel(id)); setMobileNavOpen(true); setHamburgerOpen(false); }}
                      aria-current={sidePanel === id ? "page" : undefined}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        width: "100%",
                        minHeight: 44,
                        textAlign: "left",
                        background: sidePanel === id ? "#f5f3ff" : "transparent",
                        border: "none",
                        borderRadius: 8,
                        padding: "10px 12px",
                        fontSize: 14,
                        fontWeight: 600,
                        color: sidePanel === id ? "#6366f1" : "#1a1a2e",
                        cursor: "pointer",
                      }}
                    >
                      <Icon size={16} /> {label}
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
          <Tooltip label="Command palette (Ctrl+K)" side="bottom">
          <button
            onClick={() => setPaletteOpen(true)}
            style={{
              background: "#2d2d4e",
              color: "#a0a0c0",
              border: "none",
              borderRadius: 7,
              height: 30,
              padding: "0 10px",
              fontSize: 11,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Search size={12} /> Ctrl K
          </button>
          </Tooltip>
          <Tooltip label="Export project as JSON" side="bottom">
          <button
            onClick={() => { downloadProject(state); pushToast("Project downloaded", "success"); }}
            aria-label="Export project as JSON"
            style={{
              background: "#2d2d4e",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Download size={14} />
          </button>
          </Tooltip>
          <Tooltip label="Import project from JSON" side="bottom">
          <button
            onClick={() => fileInputRef.current?.click()}
            aria-label="Import project from JSON"
            style={{
              background: "#2d2d4e",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Upload size={14} />
          </button>
          </Tooltip>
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
                pushToast("Project imported", "success");
              } else {
                pushToast("Invalid project file. Expected a navcms JSON export with a matching version.", "error");
              }
            }}
          />
          <Tooltip label="Undo (Ctrl+Z)" side="bottom">
          <button
            onClick={() => dispatch(historyActions.undo())}
            disabled={!canUndo(history)}
            aria-label="Undo"
            style={{
              background: "#2d2d4e",
              color: canUndo(history) ? "#fff" : "#4b5563",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              cursor: canUndo(history) ? "pointer" : "default",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Undo2 size={14} />
          </button>
          </Tooltip>
          <Tooltip label="Redo (Ctrl+Shift+Z)" side="bottom">
          <button
            onClick={() => dispatch(historyActions.redo())}
            disabled={!canRedo(history)}
            aria-label="Redo"
            style={{
              background: "#2d2d4e",
              color: canRedo(history) ? "#fff" : "#4b5563",
              border: "none",
              borderRadius: 7,
              width: 32,
              height: 30,
              cursor: canRedo(history) ? "pointer" : "default",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Redo2 size={14} />
          </button>
          </Tooltip>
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
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            Export Code <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div style={{ display: "flex", flex: 1, flexDirection: isMobile ? "column" : "row", overflow: isMobile ? "visible" : "hidden", position: "relative" }}>
        {/* Backdrop for the mobile nav drawer */}
        {isMobile && mobileNavOpen && (
          <button
            type="button"
            aria-label="Close panel backdrop"
            onClick={() => setMobileNavOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(15,15,30,0.4)", border: "none", padding: 0, cursor: "default", zIndex: 55 }}
          />
        )}

        {/* Left Sidebar — in-flow on desktop, overlay drawer on mobile */}
        <div
          role={isMobile && mobileNavOpen ? "dialog" : undefined}
          aria-modal={isMobile && mobileNavOpen ? true : undefined}
          aria-label={isMobile && mobileNavOpen ? `${activeSideTab.label} panel` : undefined}
          style={{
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
              width: "min(420px, 100vw)",
              height: "100dvh",
              minHeight: 0,
              maxHeight: "100dvh",
              overflow: "hidden",
              zIndex: 60,
              boxShadow: "12px 0 40px rgba(0,0,0,0.22)",
            } : {}),
          }}>
          {isMobile && mobileNavOpen && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "calc(8px + env(safe-area-inset-top)) 12px 8px", borderBottom: "1px solid #e5e7eb", flexShrink: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#1a1a2e" }}>{activeSideTab.label}</span>
              <button
                type="button"
                autoFocus
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close panel"
                style={{
                  width: 44,
                  height: 44,
                  flexShrink: 0,
                  background: "#f4f4f8",
                  border: "none",
                  borderRadius: 8,
                  cursor: "pointer",
                  color: "#374151",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <X size={18} />
              </button>
            </div>
          )}
          {/* Sidebar Tabs */}
          <div
            role="navigation"
            aria-label="Panel sections"
            style={{
              display: "flex",
              flexShrink: 0,
              background: "#fff",
              borderBottom: "1px solid #e5e7eb",
            }}>
            {SIDE_TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => dispatch(actions.setSidePanel(id))}
                aria-current={sidePanel === id ? "page" : undefined}
                style={{
                  flex: "1 1 0",
                  minWidth: 0,
                  minHeight: isMobile ? 58 : undefined,
                  background: sidePanel === id ? "#f5f3ff" : "transparent",
                  border: "none",
                  borderBottom: sidePanel === id ? "2px solid #6366f1" : "2px solid transparent",
                  padding: isMobile ? "9px 4px" : "10px 0",
                  fontSize: isMobile ? 10 : 11,
                  lineHeight: 1.2,
                  fontWeight: 700,
                  color: sidePanel === id ? "#6366f1" : "#9ca3af",
                  cursor: "pointer",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  whiteSpace: "nowrap",
                  display: "flex",
                  flexDirection: isMobile ? "column" : "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: isMobile ? 5 : 4,
                }}
              >
                <Icon size={isMobile ? 16 : 12} /> <span>{label}</span>
              </button>
            ))}
          </div>

          <div style={{ padding: isMobile ? "16px 16px calc(16px + env(safe-area-inset-bottom))" : 16, flex: 1, minHeight: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
            {sidePanel === "edit" ? (
              <>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
                  Nav Items
                </div>
                {selectedItems.length > 1 && (
                  <div style={{ marginBottom: 12, padding: 10, border: "1px solid #c7c2f5", background: "#f5f3ff", borderRadius: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#6366f1" }}>{selectedItems.length} items selected</span>
                      <button
                        onClick={() => dispatch(actions.selectItem(null))}
                        style={{ background: "none", border: "none", cursor: "pointer", fontSize: 11, fontWeight: 600, color: "#6b7280", padding: 0 }}
                      >
                        Clear
                      </button>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {([
                        { label: "Duplicate", icon: Copy, run: bulkDuplicate, danger: false, disabled: false },
                        { label: "Delete", icon: Trash2, run: bulkDelete, danger: true, disabled: false },
                        {
                          label: selectedItems.filter(i => i.type === "link").every(i => i.isCta) ? "Remove CTA" : "Make CTA",
                          icon: Target,
                          run: bulkToggleCta,
                          danger: false,
                          disabled: !selectedItems.some(i => i.type === "link"),
                        },
                        {
                          label: selectedItems.every(i => i.visibleOnMobile !== false) ? "Hide on mobile" : "Show on mobile",
                          icon: Smartphone,
                          run: () => bulkSetVisibility("visibleOnMobile"),
                          danger: false,
                          disabled: false,
                        },
                        {
                          label: selectedItems.every(i => i.visibleOnTablet !== false) ? "Hide on tablet" : "Show on tablet",
                          icon: Tablet,
                          run: () => bulkSetVisibility("visibleOnTablet"),
                          danger: false,
                          disabled: false,
                        },
                      ] as const).map(({ label, icon: Icon, run, danger, disabled }) => (
                        <Tooltip key={label} label={label}>
                          <button
                            onClick={run}
                            disabled={disabled}
                            aria-label={label}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                              background: "#fff",
                              border: "1px solid",
                              borderColor: danger ? "#fecaca" : "#e5e7eb",
                              borderRadius: 6,
                              padding: "4px 8px",
                              fontSize: 11,
                              fontWeight: 600,
                              color: disabled ? "#d1d5db" : danger ? "#ef4444" : "#374151",
                              cursor: disabled ? "default" : "pointer",
                            }}
                          >
                            <Icon size={11} /> {label}
                          </button>
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                )}
                {selectedItems.length === 1 && (
                  <div style={{ fontSize: 11, color: "#9ca3af", marginBottom: 8 }}>Tip: Ctrl/⌘+click or Shift+click to select multiple items.</div>
                )}
                <EditPanel
                  items={items}
                  selectedIds={selectedIds}
                  onSelectItem={(id, opts) => handleSelectItem(id, null, opts)}
                  onAddItem={handleAddItem}
                  onRemoveItem={(id) => dispatch(actions.deleteItem(id))}
                  onReorderItems={(dragId, targetId, position) => dispatch(actions.reorderItems(dragId, targetId, position))}
                  onContextMenuItem={openContextMenu}
                  searchQuery={searchQuery}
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
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          ...(fullscreen ? { position: "fixed", inset: 0, zIndex: 300, background: "#f4f4f8" } : {}),
        }}>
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
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <div style={{
                background: "#f4f4f8",
                borderRadius: 8,
                padding: 3,
                display: "flex",
                gap: 2,
              }}>
                {([{ id: "preview", label: "Layout Preview", icon: PanelTop }, { id: "structure", label: "Structure Map", icon: ListTree }] as const).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => { dispatch(actions.setView(id)); setActiveMenu(null); }}
                    style={{
                      background: view === id ? "#fff" : "transparent",
                      border: "none",
                      borderRadius: 6,
                      padding: "6px 12px",
                      fontSize: 13,
                      fontWeight: 600,
                      color: view === id ? "#1a1a2e" : "#9ca3af",
                      cursor: "pointer",
                      boxShadow: view === id ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <Icon size={13} /> {label}
                  </button>
                ))}
              </div>

              {/* Edit / Preview mode toggle */}
              <div style={{ background: "#f4f4f8", borderRadius: 8, padding: 3, display: "flex", gap: 2, marginLeft: 6 }}>
                {([{ id: "edit", icon: Pencil, title: "Edit mode — click a nav item to edit it" }, { id: "preview", icon: Eye, title: "Preview mode — click a nav item to open its menu" }] as const).map(({ id, icon: Icon, title }) => (
                  <Tooltip key={id} label={title} side="bottom">
                  <button
                    onClick={() => {
                      dispatch(actions.setInteractionMode(id));
                      if (id === "edit") setActiveMenu(null);
                    }}
                    aria-label={title}
                    style={{
                      background: interactionMode === id ? "#fff" : "transparent",
                      border: "none",
                      borderRadius: 6,
                      padding: "6px 10px",
                      cursor: "pointer",
                      boxShadow: interactionMode === id ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                      color: interactionMode === id ? "#1a1a2e" : "#9ca3af",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Icon size={14} />
                  </button>
                  </Tooltip>
                ))}
              </div>

              {/* Search */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#f4f4f8", borderRadius: 8, padding: "5px 10px", marginLeft: 6, minWidth: 150, flex: isMobile ? 1 : "0 1 200px" }}>
                <Search size={13} color="#9ca3af" style={{ flexShrink: 0 }} />
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search items…"
                  aria-label="Search navigation items"
                  style={{ border: "none", background: "transparent", outline: "none", fontSize: 12, width: "100%", minWidth: 0, color: "#1a1a2e" }}
                />
                {searchQuery && (
                  <Tooltip label="Clear search" side="bottom">
                    <button onClick={() => setSearchQuery("")} aria-label="Clear search" style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", color: "#9ca3af" }}>
                      <X size={12} />
                    </button>
                  </Tooltip>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              {([{ id: "desktop", icon: Monitor }, { id: "tablet", icon: Tablet }, { id: "mobile", icon: Smartphone }] as const).map(({ id, icon: Icon }) => (
                <Tooltip key={id} label={`${id} device`} side="bottom">
                <button
                  aria-label={`${id} device`}
                  onClick={() => dispatch(actions.setDevice(id))}
                  style={{
                    background: device === id ? "#f5f3ff" : "transparent",
                    border: "1px solid",
                    borderColor: device === id ? "#c4b5fd" : "#e5e7eb",
                    borderRadius: 6,
                    padding: "5px 8px",
                    cursor: "pointer",
                    color: device === id ? "#6366f1" : "#6b7280",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <Icon size={14} />
                </button>
                </Tooltip>
              ))}

              {/* Zoom + fullscreen */}
              <div style={{ display: "flex", alignItems: "center", gap: 2, marginLeft: 6, background: "#f4f4f8", borderRadius: 8, padding: 3 }}>
                <Tooltip label="Zoom out" side="bottom">
                  <button onClick={() => setZoom(z => Math.max(0.5, +(z - 0.1).toFixed(2)))} aria-label="Zoom out" style={{ background: "transparent", border: "none", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#6b7280", display: "flex", alignItems: "center" }}>
                    <ZoomOut size={13} />
                  </button>
                </Tooltip>
                <Tooltip label="Reset zoom to 100%" side="bottom">
                  <button onClick={() => setZoom(1)} aria-label="Reset zoom" style={{ background: "transparent", border: "none", borderRadius: 6, padding: "5px 4px", cursor: "pointer", fontSize: 11, fontWeight: 600, color: "#6b7280", minWidth: 38 }}>
                    {Math.round(zoom * 100)}%
                  </button>
                </Tooltip>
                <Tooltip label="Zoom in" side="bottom">
                  <button onClick={() => setZoom(z => Math.min(2, +(z + 0.1).toFixed(2)))} aria-label="Zoom in" style={{ background: "transparent", border: "none", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: "#6b7280", display: "flex", alignItems: "center" }}>
                    <ZoomIn size={13} />
                  </button>
                </Tooltip>
                <Tooltip label={fullscreen ? "Exit fullscreen (Esc)" : "Fullscreen preview"} side="bottom">
                  <button onClick={() => setFullscreen(f => !f)} aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen preview"} style={{ background: fullscreen ? "#fff" : "transparent", border: "none", borderRadius: 6, padding: "5px 6px", cursor: "pointer", color: fullscreen ? "#6366f1" : "#6b7280", display: "flex", alignItems: "center" }}>
                    {fullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                  </button>
                </Tooltip>
              </div>
            </div>
          </div>

          {/* Canvas Area */}
          <div
            style={{ flex: 1, overflow: "auto", padding: view === "preview" ? 0 : 24 }}
            onClick={() => { setActiveMenu(null); dispatch(actions.selectItem(null)); }}
          >
            <div style={{ transform: `scale(${zoom})`, transformOrigin: "top left", width: zoom !== 1 ? `${100 / zoom}%` : "100%" }}>
            {view === "preview" ? (
              <div onClick={e => e.stopPropagation()}>
                <div style={{
                  maxWidth: device === "tablet" ? 768 : device === "mobile" ? 390 : "none",
                  margin: device === "desktop" ? "0" : "0 auto",
                  ...(device !== "desktop" ? { border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" } : {}),
                }}>
                <NavbarPreview items={items} activeMenu={activeMenu} setActiveMenu={setActiveMenu} appearance={appearance} selectedId={selectedId} selectedSub={selectedSub} onSelectItem={handleSelectItem} onAddItemAt={addItemAt} interactionMode={interactionMode} device={device} tokens={tokens} mappings={mappings} onContextMenuItem={openContextMenu} searchQuery={searchQuery} />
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
                    color: "#9ca3af",
                  }}><Puzzle size={26} /></div>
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
                    {([{ icon: Zap, title: "Fast setup", desc: "Import your design tokens and start editing immediately." }, { icon: Palette, title: "On-brand", desc: "Every colour and font follows your design system." }, { icon: Package, title: "Export ready", desc: "Copy production code with token references preserved." }] as const).map(({ icon: Icon, title, desc }) => (
                      <div key={title} style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 20, background: "#fff" }}>
                        <div style={{ marginBottom: 8, color: "#6366f1", display: "flex" }}><Icon size={22} /></div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "#1a1a2e", marginBottom: 4 }}>{title}</div>
                        <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>{desc}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div onClick={e => e.stopPropagation()}>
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
                  {items.length === 0 && !searchQuery.trim() && (
                    <EmptyState
                      icon={ListTree}
                      title="No nav items yet"
                      description="Add items in the Items panel and they will appear here as an interactive tree."
                    />
                  )}
                  {visibleStructureItems.map(item => (
                    <StructureNode
                      key={item.id}
                      item={item}
                      depth={0}
                      selectedId={selectedId}
                      selectedIds={selectedIds}
                      selectedSub={selectedSub}
                      onSelect={handleSelectItem}
                      onContextMenuItem={openContextMenu}
                      searchQuery={searchQuery}
                    />
                  ))}
                  {items.length > 0 && visibleStructureItems.length === 0 && (
                    <EmptyState
                      icon={Search}
                      title={`No matches for “${searchQuery}”`}
                      description="Try a different label, URL or column name."
                    />
                  )}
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
        </div>

        {/* Right inspector — selected element properties */}
        {!selectedItem && !isMobile && (
          <div style={{ width: 280, flexShrink: 0, borderLeft: "1px solid #e5e7eb", background: "#fff" }}>
            <EmptyState
              icon={MousePointerClick}
              title="Nothing selected"
              description="Click a nav item on the canvas, in the structure tree, or in the list to edit its properties."
            />
          </div>
        )}
        {selectedItem && (
          <>
            {!isMobile && !inspectorCollapsed && (
              <div
                onMouseDown={startInspectorResize}
                onMouseEnter={e => { if (!resizingInspector.current) e.currentTarget.style.background = "#c7c2f5" }}
                onMouseLeave={e => { if (!resizingInspector.current) e.currentTarget.style.background = "transparent" }}
                style={{ width: 6, flexShrink: 0, cursor: "col-resize", background: "transparent", transition: "background 0.15s" }}
              />
            )}
            <div
              style={{
                ...(isMobile
                  ? { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, width: "100%", zIndex: 70, display: "flex", flexDirection: "column", overflow: "hidden" }
                  : inspectorCollapsed
                    ? { width: 44, flexShrink: 0, borderLeft: "1px solid #e5e7eb" }
                    : { width: inspectorWidth, flexShrink: 0, borderLeft: "1px solid #e5e7eb", boxShadow: "-4px 0 20px rgba(0,0,0,0.04)" }),
                background: "#fff",
                overflowY: "auto",
              }}
            >
              {inspectorCollapsed && !isMobile ? (
                <Tooltip label="Expand inspector">
                  <button
                    onClick={() => setInspectorCollapsed(false)}
                    aria-label="Expand inspector"
                    style={{ width: "100%", padding: "12px 0", background: "#fff", border: "none", cursor: "pointer", color: "#6366f1", display: "flex", justifyContent: "center" }}
                  >
                    <PanelRightOpen size={16} />
                  </button>
                </Tooltip>
              ) : (
                <InspectorPanel
                  item={selectedItem}
                  sub={selectedSub}
                  crumbs={crumbs}
                  onUpdate={updateItemFull}
                  onChangeType={changeItemType}
                  onDelete={(id) => dispatch(actions.deleteItem(id))}
                  onClose={() => dispatch(actions.selectItem(null))}
                  onSelect={handleSelectItem}
                  onToggleCollapse={!isMobile ? () => setInspectorCollapsed(true) : undefined}
                  appearance={appearance}
                  onAppearanceField={setAppearanceField}
                />
              )}
            </div>
          </>
        )}
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          entries={contextEntries}
          onClose={() => setContextMenu(null)}
        />
      )}

      {paletteOpen && <CommandPalette commands={paletteCommands} onClose={() => setPaletteOpen(false)} />}

      <CodePreviewSheet
        open={showCodeSheet}
        onOpenChange={setShowCodeSheet}
        items={items}
        appearance={appearance}
        mappings={mappings}
      />

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
    </ToastContext.Provider>
  );
}
