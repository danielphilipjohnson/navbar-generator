import type {
  NavItem,
  AppearanceSettings,
  DropdownNavItem,
  MegaNavItem,
  SubSelection,
} from "./types";
import type { DesignTokens, SemanticMappings, ThemeMode, CustomFont } from "@/lib/design-tokens";

export const PROJECT_VERSION = 1;

export type ViewMode = "preview" | "structure";
export type SidePanel = "edit" | "settings" | "templates" | "projects";
export type InteractionMode = "edit" | "preview";
export type Device = "desktop" | "tablet" | "mobile";

export interface ProjectState {
  version: number;
  items: NavItem[];
  appearance: AppearanceSettings;
  tokens: DesignTokens;
  mappings: SemanticMappings;
  themeMode: ThemeMode;
  customFonts: CustomFont[];
  selectedId: string | null;
  selectedIds: string[];
  selectedSub: SubSelection | null;
  selectedTemplate: string;
  view: ViewMode;
  sidePanel: SidePanel;
  interactionMode: InteractionMode;
  device: Device;
}

export const defaultAppearance: AppearanceSettings = {
  logo: "acme.",
  brandColor: "#6366f1",
  fontFamily: "Inter",
  fontSize: 14,
  fontWeight: "500",
  lineHeight: 1.5,
  bgColor: "#ffffff",
  textColor: "#1a1a2e",
  hoverBg: "#f5f3ff",
  activeBg: "#eef2ff",
  borderColor: "#e5e7eb",
  height: 64,
  menuWidth: 280,
  unit: "px",
  padding: 32,
  paddingY: 0,
  margin: 0,
  layout: "logo-left-links-right",
  menuAlignment: "Aligned to item",
  borderRadius: 12,
  borderWidth: 1,
  menuShadow: true,
  shadowIntensity: "Medium",
  shadowBlur: 30,
  animationEffect: "Fade",
  animationDuration: 150,
  openOn: "Click",
  openDelay: 0,
  closeBehaviour: "On mouse leave",
  mobileMenuPattern: "drawer",
  stickyMode: "none",
  transparentInitial: false,
  overflowMode: "collapse",
  megaGridColumns: 3,
  megaGridGap: 24,
  megaColumnWidth: 240,
  a11y: { reducedMotion: false, focusRing: true, focusRingColor: "#6366f1", ariaLabels: true, skipLink: true },
  responsiveOverrides: { tablet: {}, mobile: {} },
};

export function createInitialState(items: NavItem[]): ProjectState {
  return {
    version: PROJECT_VERSION,
    items,
    appearance: { ...defaultAppearance },
    tokens: { colors: {}, fontFamily: {}, fontSize: {}, fontWeight: {}, spacing: {}, borderRadius: {}, shadows: {}, breakpoints: {}, zIndex: {} },
    mappings: { navbarBackground: { kind: "inherit" }, linkColor: { kind: "inherit" }, linkHover: { kind: "inherit" }, linkActive: { kind: "inherit" }, ctaBackground: { kind: "inherit" }, ctaText: { kind: "inherit" }, menuSurface: { kind: "inherit" }, borderColor: { kind: "inherit" }, fontFamily: { kind: "inherit" }, fontSize: { kind: "inherit" }, fontWeight: { kind: "inherit" }, borderRadius: { kind: "inherit" }, menuShadow: { kind: "inherit" } },
    themeMode: "light",
    customFonts: [],
    selectedId: null,
    selectedIds: [],
    selectedSub: null,
    selectedTemplate: "mega",
    view: "preview",
    sidePanel: "edit",
    interactionMode: "edit",
    device: "desktop",
  };
}

export type EditorAction =
  | { type: "SET_ITEMS"; items: NavItem[] }
  | { type: "ADD_ITEM"; item: NavItem; index?: number }
  | { type: "UPDATE_ITEM"; item: NavItem }
  | { type: "DELETE_ITEM"; id: string }
  | { type: "REORDER_ITEMS"; dragId: string; targetId: string; position: "above" | "below" }
  | { type: "CHANGE_ITEM_TYPE"; id: string; newType: string }
  | { type: "SET_APPEARANCE_FIELD"; key: keyof AppearanceSettings; value: AppearanceSettings[keyof AppearanceSettings] }
  | { type: "SET_APPEARANCE"; appearance: AppearanceSettings }
  | { type: "SELECT_ITEM"; id: string | null; sub?: SubSelection | null; additive?: boolean }
  | { type: "SET_SELECTION"; ids: string[] }
  | { type: "SET_VIEW"; view: ViewMode }
  | { type: "SET_SIDE_PANEL"; panel: SidePanel }
  | { type: "SET_INTERACTION_MODE"; mode: InteractionMode }
  | { type: "SET_DEVICE"; device: Device }
  | { type: "LOAD_TEMPLATE"; templateKey: string; items: NavItem[] }
  | { type: "SET_TOKENS"; tokens: DesignTokens }
  | { type: "SET_MAPPING"; slot: keyof SemanticMappings; value: SemanticMappings[keyof SemanticMappings] }
  | { type: "SET_THEME_MODE"; mode: ThemeMode }
  | { type: "ADD_CUSTOM_FONT"; font: CustomFont }
  | { type: "REMOVE_CUSTOM_FONT"; name: string }
  | { type: "HYDRATE"; state: ProjectState };

export function editorReducer(state: ProjectState, action: EditorAction): ProjectState {
  switch (action.type) {
    case "SET_ITEMS":
      return { ...state, items: action.items };

    case "ADD_ITEM": {
      const items = [...state.items];
      if (action.index !== undefined) {
        items.splice(action.index, 0, action.item);
      } else {
        items.push(action.item);
      }
      return { ...state, items, selectedId: action.item.id, selectedIds: [action.item.id], selectedSub: null };
    }

    case "UPDATE_ITEM":
      return {
        ...state,
        items: state.items.map(item => (item.id === action.item.id ? action.item : item)),
      };

    case "DELETE_ITEM": {
      const selectedIds = state.selectedIds.filter(id => id !== action.id);
      const primaryGone = state.selectedId === action.id;
      return {
        ...state,
        items: state.items.filter(item => item.id !== action.id),
        selectedIds,
        selectedId: primaryGone ? (selectedIds[selectedIds.length - 1] ?? null) : state.selectedId,
        selectedSub: primaryGone ? null : state.selectedSub,
      };
    }

    case "REORDER_ITEMS": {
      const arr = [...state.items];
      const fromIdx = arr.findIndex(i => i.id === action.dragId);
      const toIdx = arr.findIndex(i => i.id === action.targetId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return state;
      const [moved] = arr.splice(fromIdx, 1);
      const insertAt = fromIdx < toIdx
        ? (action.position === "above" ? toIdx - 1 : toIdx)
        : (action.position === "above" ? toIdx : toIdx + 1);
      arr.splice(insertAt, 0, moved);
      return { ...state, items: arr };
    }

    case "CHANGE_ITEM_TYPE": {
      const newType = action.newType;
      return {
        ...state,
        items: state.items.map(item => {
          if (item.id !== action.id) return item;
          const base = {
            id: item.id,
            label: item.label,
            href: item.href,
            ...(item.isCta && newType === "link" ? { isCta: true as const } : {}),
          };
          if (newType === "dropdown") {
            const children =
              "children" in item && item.children
                ? item.children
                : [{ id: `${action.id}-1`, label: "New Link", href: "/new-link" }];
            return { ...base, type: "dropdown" as const, children };
          }
          if (newType === "mega") {
            const columns =
              "columns" in item && item.columns
                ? item.columns
                : [{ heading: "New Section", links: [{ label: "Link", href: "/link", desc: "" }] }];
            return { ...base, type: "mega" as const, columns };
          }
          return { ...base, type: "link" as const };
        }),
      };
    }

    case "SET_APPEARANCE_FIELD":
      return {
        ...state,
        appearance: { ...state.appearance, [action.key]: action.value },
      };

    case "SET_APPEARANCE":
      return { ...state, appearance: action.appearance };

    case "SELECT_ITEM": {
      if (!action.id) {
        return { ...state, selectedId: null, selectedIds: [], selectedSub: null };
      }
      if (action.additive) {
        const base = state.selectedIds.length ? state.selectedIds : state.selectedId ? [state.selectedId] : [];
        const exists = base.includes(action.id);
        const selectedIds = exists ? base.filter(id => id !== action.id) : [...base, action.id];
        if (exists) {
          const primaryGone = state.selectedId === action.id;
          return {
            ...state,
            selectedIds,
            selectedId: primaryGone ? (selectedIds[selectedIds.length - 1] ?? null) : state.selectedId,
            selectedSub: primaryGone ? null : state.selectedSub,
          };
        }
        return { ...state, selectedIds, selectedId: action.id, selectedSub: null };
      }
      return { ...state, selectedId: action.id, selectedIds: [action.id], selectedSub: action.sub ?? null };
    }

    case "SET_SELECTION": {
      const ids = action.ids.filter(id => state.items.some(i => i.id === id));
      return { ...state, selectedIds: ids, selectedId: ids[ids.length - 1] ?? null, selectedSub: null };
    }

    case "SET_VIEW":
      return { ...state, view: action.view };

    case "SET_SIDE_PANEL":
      return { ...state, sidePanel: action.panel };

    case "SET_INTERACTION_MODE":
      return { ...state, interactionMode: action.mode };

    case "SET_DEVICE":
      return { ...state, device: action.device };

    case "LOAD_TEMPLATE":
      return {
        ...state,
        selectedTemplate: action.templateKey,
        items: action.items,
        selectedId: null,
        selectedIds: [],
        selectedSub: null,
      };

    case "SET_TOKENS":
      return { ...state, tokens: action.tokens };

    case "SET_MAPPING":
      return { ...state, mappings: { ...state.mappings, [action.slot]: action.value } };

    case "SET_THEME_MODE":
      return { ...state, themeMode: action.mode };

    case "ADD_CUSTOM_FONT":
      return { ...state, customFonts: [...state.customFonts.filter(f => f.name !== action.font.name), action.font] };

    case "REMOVE_CUSTOM_FONT":
      return { ...state, customFonts: state.customFonts.filter(f => f.name !== action.name) };

    case "HYDRATE":
      return {
        ...action.state,
        selectedSub: action.state.selectedSub ?? null,
        selectedIds: action.state.selectedIds ?? (action.state.selectedId ? [action.state.selectedId] : []),
      };

    default:
      return state;
  }
}

// ── Selectors ────────────────────────────────────────────────

export function selectSelectedItem(state: ProjectState): NavItem | null {
  return state.items.find(i => i.id === state.selectedId) ?? null;
}

export function selectSelectedItems(state: ProjectState): NavItem[] {
  const ids = state.selectedIds.length ? state.selectedIds : state.selectedId ? [state.selectedId] : [];
  return state.items.filter(i => ids.includes(i.id));
}

export function selectVisibleItems(state: ProjectState): NavItem[] {
  return state.items.filter(it => {
    if (state.device === "mobile") return it.visibleOnMobile !== false;
    if (state.device === "tablet") return it.visibleOnTablet !== false;
    return true;
  });
}

export function selectIsItemSelected(state: ProjectState, id: string): boolean {
  return state.selectedId === id;
}

export function subSelectionEquals(a: SubSelection | null | undefined, b: SubSelection | null | undefined): boolean {
  if (!a || !b) return a === b;
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case "column":
      return a.columnIndex === (b as typeof a).columnIndex;
    case "link":
      return a.columnIndex === (b as typeof a).columnIndex && a.linkIndex === (b as typeof a).linkIndex;
    case "child":
      return a.childId === (b as typeof a).childId;
    case "grid-item":
      return a.gridIndex === (b as typeof a).gridIndex;
    case "featured":
      return true;
  }
}

export interface Breadcrumb {
  label: string;
  itemId: string;
  sub: SubSelection | null;
}

export function selectBreadcrumbs(state: ProjectState): Breadcrumb[] {
  const item = selectSelectedItem(state);
  if (!item) return [];
  const crumbs: Breadcrumb[] = [{ label: item.isCta ? `CTA: ${item.label}` : item.label, itemId: item.id, sub: null }];
  const sub = state.selectedSub;
  if (!sub) return crumbs;
  if (sub.kind === "child") {
    if (item.type !== "dropdown") return [];
    const child = item.children.find(c => c.id === sub.childId);
    if (!child) return [];
    crumbs.push({ label: child.label, itemId: item.id, sub });
    return crumbs;
  }
  if (item.type !== "mega") return [];
  if (sub.kind === "featured") {
    if (!item.featured) return [];
    crumbs.push({ label: item.featured.title || "Featured card", itemId: item.id, sub });
    return crumbs;
  }
  if (sub.kind === "grid-item") {
    const g = item.grid?.items[sub.gridIndex];
    if (!g) return [];
    crumbs.push({ label: g.title, itemId: item.id, sub });
    return crumbs;
  }
  const col = item.columns[sub.columnIndex];
  if (!col) return [];
  if (sub.kind === "column") {
    crumbs.push({ label: col.heading || "Column", itemId: item.id, sub });
    return crumbs;
  }
  const link = col.links[sub.linkIndex];
  if (!link) return [];
  crumbs.push({ label: col.heading || "Column", itemId: item.id, sub: { kind: "column", columnIndex: sub.columnIndex } });
  crumbs.push({ label: link.label, itemId: item.id, sub });
  return crumbs;
}

// ── Action creators ──────────────────────────────────────────

export const actions = {
  setItems: (items: NavItem[]): EditorAction => ({ type: "SET_ITEMS", items }),
  addItem: (item: NavItem, index?: number): EditorAction => ({ type: "ADD_ITEM", item, index }),
  updateItem: (item: NavItem): EditorAction => ({ type: "UPDATE_ITEM", item }),
  deleteItem: (id: string): EditorAction => ({ type: "DELETE_ITEM", id }),
  reorderItems: (dragId: string, targetId: string, position: "above" | "below"): EditorAction => ({
    type: "REORDER_ITEMS", dragId, targetId, position,
  }),
  changeItemType: (id: string, newType: string): EditorAction => ({ type: "CHANGE_ITEM_TYPE", id, newType }),
  setAppearanceField: <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]): EditorAction => ({
    type: "SET_APPEARANCE_FIELD", key, value,
  }),
  setAppearance: (appearance: AppearanceSettings): EditorAction => ({ type: "SET_APPEARANCE", appearance }),
  selectItem: (id: string | null, sub: SubSelection | null = null, opts?: { additive?: boolean }): EditorAction => ({
    type: "SELECT_ITEM", id, sub, additive: opts?.additive,
  }),
  setSelection: (ids: string[]): EditorAction => ({ type: "SET_SELECTION", ids }),
  setView: (view: ViewMode): EditorAction => ({ type: "SET_VIEW", view }),
  setSidePanel: (panel: SidePanel): EditorAction => ({ type: "SET_SIDE_PANEL", panel }),
  setInteractionMode: (mode: InteractionMode): EditorAction => ({ type: "SET_INTERACTION_MODE", mode }),
  setDevice: (device: Device): EditorAction => ({ type: "SET_DEVICE", device }),
  loadTemplate: (templateKey: string, items: NavItem[]): EditorAction => ({ type: "LOAD_TEMPLATE", templateKey, items }),
  setTokens: (tokens: DesignTokens): EditorAction => ({ type: "SET_TOKENS", tokens }),
  setMapping: <K extends keyof SemanticMappings>(slot: K, value: SemanticMappings[K]): EditorAction => ({ type: "SET_MAPPING", slot, value }),
  setThemeMode: (mode: ThemeMode): EditorAction => ({ type: "SET_THEME_MODE", mode }),
  addCustomFont: (font: CustomFont): EditorAction => ({ type: "ADD_CUSTOM_FONT", font }),
  removeCustomFont: (name: string): EditorAction => ({ type: "REMOVE_CUSTOM_FONT", name }),
  hydrate: (state: ProjectState): EditorAction => ({ type: "HYDRATE", state }),
};

// ── Type guards for narrowing NavItem unions ───────────────────

export function isDropdownItem(item: NavItem): item is DropdownNavItem {
  return item.type === "dropdown";
}

export function isMegaItem(item: NavItem): item is MegaNavItem {
  return item.type === "mega";
}

// ── Undo / Redo history ──────────────────────────────────────

const UNDOABLE_ACTIONS = new Set<EditorAction["type"]>([
  "SET_ITEMS",
  "ADD_ITEM",
  "UPDATE_ITEM",
  "DELETE_ITEM",
  "REORDER_ITEMS",
  "CHANGE_ITEM_TYPE",
  "SET_APPEARANCE_FIELD",
  "SET_APPEARANCE",
  "LOAD_TEMPLATE",
  "SET_TOKENS",
  "SET_MAPPING",
  "SET_THEME_MODE",
  "ADD_CUSTOM_FONT",
  "REMOVE_CUSTOM_FONT",
]);

const HISTORY_LIMIT = 100;

export interface HistoryState {
  past: ProjectState[];
  present: ProjectState;
  future: ProjectState[];
}

export type HistoryAction = EditorAction | { type: "UNDO" } | { type: "REDO" };

export function initHistory(initial: ProjectState): HistoryState {
  return { past: [], present: initial, future: [] };
}

export function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  if (action.type === "UNDO") {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    return {
      past: state.past.slice(0, -1),
      present: previous,
      future: [state.present, ...state.future].slice(0, HISTORY_LIMIT),
    };
  }
  if (action.type === "REDO") {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    return {
      past: [...state.past, state.present].slice(-HISTORY_LIMIT),
      present: next,
      future: state.future.slice(1),
    };
  }

  const nextPresent = editorReducer(state.present, action);
  if (nextPresent === state.present) return state;

  if (!UNDOABLE_ACTIONS.has(action.type)) {
    return { ...state, present: nextPresent };
  }

  return {
    past: [...state.past, state.present].slice(-HISTORY_LIMIT),
    present: nextPresent,
    future: [],
  };
}

export function canUndo(state: HistoryState): boolean {
  return state.past.length > 0;
}

export function canRedo(state: HistoryState): boolean {
  return state.future.length > 0;
}

export const historyActions = {
  undo: (): HistoryAction => ({ type: "UNDO" }),
  redo: (): HistoryAction => ({ type: "REDO" }),
};
