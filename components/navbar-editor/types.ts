import type * as React from "react";

export type NavigationType = 'link' | 'dropdown' | 'mega';

export interface BaseNavItem {
  id: string;
  label: string;
  href: string;
  isCta?: boolean;
  visibleOnMobile?: boolean;
  visibleOnTablet?: boolean;
}

export interface SimpleNavItem extends BaseNavItem {
  type: 'link';
}

export interface DropdownChild {
  id: string;
  label: string;
  href: string;
}

export interface DropdownNavItem extends BaseNavItem {
  type: 'dropdown';
  children: DropdownChild[];
}

export interface MegaMenuLink {
  label: string;
  href: string;
  desc?: string;
  icon?: string;
}

export type MegaMenuColumnType = "links" | "rich" | "feature" | "editorial" | "product" | "blank";

export interface MegaMenuColumn {
  heading: string;
  desc?: string;
  icon?: string;
  type?: MegaMenuColumnType;
  links: MegaMenuLink[];
  feature?: MegaMenuFeatured;
}

export interface MegaMenuFeatured {
  badge?: string;
  image?: string;
  title: string;
  desc?: string;
  ctaLabel?: string;
  ctaHref?: string;
  bg?: string;
}

export interface MegaMenuGridItem {
  icon?: string;
  title: string;
  desc?: string;
  href?: string;
}

export interface MegaMenuGrid {
  heading?: string;
  items: MegaMenuGridItem[];
}

export interface MegaNavItem extends BaseNavItem {
  type: 'mega';
  columns: MegaMenuColumn[];
  featured?: MegaMenuFeatured;
  grid?: MegaMenuGrid;
}

export type NavItem = SimpleNavItem | DropdownNavItem | MegaNavItem;

export type SubSelection =
  | { kind: "column"; columnIndex: number }
  | { kind: "link"; columnIndex: number; linkIndex: number }
  | { kind: "child"; childId: string }
  | { kind: "grid-item"; gridIndex: number }
  | { kind: "featured" };

export interface SelectOptions {
  additive?: boolean;
}

export type ExportedDropdownChild = Omit<DropdownChild, "id">;

export type ExportedNavItem =
  | Omit<SimpleNavItem, "id">
  | (Omit<DropdownNavItem, "id" | "children"> & { children: ExportedDropdownChild[] })
  | Omit<MegaNavItem, "id">;

export interface Template {
  name: string;
  icon: string;
  items: NavItem[];
}

export interface Templates {
  [key: string]: Template;
}

export type UnitType = "px" | "rem" | "em" | "%";

export type NavbarLayout = "logo-left-links-right" | "logo-left-links-centre" | "logo-centre-split" | "logo-left-links-left" | "floating" | "stacked";

export type MobileMenuPattern = "drawer" | "accordion" | "dropdown" | "fullscreen";

export type StickyMode = "none" | "sticky" | "fixed" | "hide-on-scroll" | "transparent-solid";

export type OverflowMode = "scroll" | "collapse" | "wrap";

export interface ResponsiveOverride {
  height?: number;
  padding?: number;
  paddingY?: number;
  fontSize?: number;
  layout?: NavbarLayout;
  visible?: boolean;
}

export interface AccessibilitySettings {
  reducedMotion: boolean;
  focusRing: boolean;
  focusRingColor: string;
  ariaLabels: boolean;
  skipLink: boolean;
}

export interface AppearanceSettings {
  logo: string;
  brandColor: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  lineHeight: number;
  bgColor: string;
  textColor: string;
  hoverBg: string;
  activeBg: string;
  borderColor: string;
  height: number;
  menuWidth: number;
  unit: UnitType;
  padding: number;
  paddingY: number;
  margin: number;
  layout: NavbarLayout;
  menuAlignment: string;
  borderRadius: number;
  borderWidth: number;
  menuShadow: boolean;
  shadowIntensity: string;
  shadowBlur: number;
  animationEffect: string;
  animationDuration: number;
  openOn: string;
  openDelay: number;
  closeBehaviour: string;
  mobileMenuPattern: MobileMenuPattern;
  stickyMode: StickyMode;
  transparentInitial: boolean;
  overflowMode: OverflowMode;
  megaGridColumns: number;
  megaGridGap: number;
  megaColumnWidth: number;
  a11y: AccessibilitySettings;
  responsiveOverrides: Record<"tablet" | "mobile", ResponsiveOverride>;
}

// Component Prop Interfaces
export interface NavbarPreviewProps {
  items: NavItem[];
  activeMenu: string | null;
  setActiveMenu: (id: string | null) => void;
  appearance: AppearanceSettings;
  selectedId?: string | null;
  selectedSub?: SubSelection | null;
  onSelectItem?: (id: string, sub?: SubSelection | null) => void;
  onAddItemAt?: (index: number) => void;
  interactionMode: "edit" | "preview";
  device?: "desktop" | "tablet" | "mobile";
  tokens?: import("@/lib/design-tokens").DesignTokens;
  mappings?: import("@/lib/design-tokens").SemanticMappings;
  onContextMenuItem?: (e: React.MouseEvent, id: string, sub: SubSelection | null) => void;
  searchQuery?: string;
}

export interface StructureNodeProps {
  item: NavItem;
  depth?: number;
  selectedId?: string | null;
  selectedIds?: string[];
  selectedSub?: SubSelection | null;
  onSelect?: (id: string, sub?: SubSelection | null, opts?: SelectOptions) => void;
  onContextMenuItem?: (e: React.MouseEvent, id: string, sub: SubSelection | null) => void;
  searchQuery?: string;
}

export interface InlineFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export interface DropdownEditorProps {
  item: DropdownNavItem;
  onUpdate: (item: DropdownNavItem) => void;
  onBack?: () => void;
  selectedSub?: SubSelection | null;
  onSelectSub?: (sub: SubSelection | null) => void;
}

export interface MegaMenuEditorProps {
  item: MegaNavItem;
  onUpdate: (item: MegaNavItem) => void;
  onBack?: () => void;
  selectedSub?: SubSelection | null;
  onSelectSub?: (sub: SubSelection | null) => void;
  appearance?: AppearanceSettings;
  onAppearanceField?: <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => void;
}

export interface InspectorPanelProps {
  item: NavItem;
  sub: SubSelection | null;
  crumbs: import("./store").Breadcrumb[];
  onUpdate: (item: NavItem) => void;
  onChangeType: (id: string, newType: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
  onSelect: (id: string | null, sub?: SubSelection | null) => void;
  onToggleCollapse?: () => void;
  appearance?: AppearanceSettings;
  onAppearanceField?: <K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) => void;
}

export interface EditPanelProps {
  items: NavItem[];
  selectedIds: string[];
  onSelectItem: (id: string | null, opts?: SelectOptions) => void;
  onAddItem: (label: string) => void;
  onRemoveItem: (id: string) => void;
  onReorderItems: (dragId: string, targetId: string, position: "above" | "below") => void;
  onContextMenuItem?: (e: React.MouseEvent, id: string, sub: SubSelection | null) => void;
  searchQuery?: string;
}

export interface CodePreviewSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: string;
  items: ExportedNavItem[];
}
