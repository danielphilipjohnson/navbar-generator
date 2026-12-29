import type * as React from "react";
import type { AppearanceSettings } from "./types";

export const THEME_PRESETS: { name: string; accent: string; bg: string; theme: Partial<AppearanceSettings> }[] = [
  {
    name: "Modern SaaS", accent: "#6366f1", bg: "#ffffff",
    theme: {
      brandColor: "#6366f1", bgColor: "#ffffff", textColor: "#1a1a2e",
      hoverBg: "#f5f3ff", activeBg: "#eef2ff", borderColor: "#e5e7eb",
      fontFamily: "Inter", fontWeight: "500", borderRadius: 12, menuShadow: true, shadowIntensity: "Medium",
    },
  },
  {
    name: "Minimal", accent: "#111827", bg: "#ffffff",
    theme: {
      brandColor: "#111827", bgColor: "#ffffff", textColor: "#111827",
      hoverBg: "#f3f4f6", activeBg: "#e5e7eb", borderColor: "#e5e7eb",
      fontFamily: "Inter", fontWeight: "400", borderRadius: 4, menuShadow: false, shadowIntensity: "None",
    },
  },
  {
    name: "Corporate", accent: "#1e40af", bg: "#f8fafc",
    theme: {
      brandColor: "#1e40af", bgColor: "#f8fafc", textColor: "#1e293b",
      hoverBg: "#e0e7ff", activeBg: "#c7d2fe", borderColor: "#cbd5e1",
      fontFamily: "Inter", fontWeight: "600", borderRadius: 6, menuShadow: true, shadowIntensity: "Light",
    },
  },
  {
    name: "E-commerce", accent: "#ea580c", bg: "#fff7ed",
    theme: {
      brandColor: "#ea580c", bgColor: "#fff7ed", textColor: "#431407",
      hoverBg: "#ffedd5", activeBg: "#fed7aa", borderColor: "#fdba74",
      fontFamily: "DM Sans", fontWeight: "600", borderRadius: 10, menuShadow: true, shadowIntensity: "Strong",
    },
  },
  {
    name: "Editorial", accent: "#292524", bg: "#faf9f7",
    theme: {
      brandColor: "#292524", bgColor: "#faf9f7", textColor: "#292524",
      hoverBg: "#f5f5f4", activeBg: "#e7e5e4", borderColor: "#d6d3d1",
      fontFamily: "Georgia", fontWeight: "400", borderRadius: 2, menuShadow: false, shadowIntensity: "None",
    },
  },
];

export type SettingField = {
  label: string;
  type: "text" | "number" | "color" | "select" | "toggle";
  appearanceKey: keyof AppearanceSettings;
  options?: string[];
  placeholder?: string;
};

export const DESIGN_CATEGORIES: { id: string; label: string; icon: string; fields: SettingField[] }[] = [
  {
    id: "typography", label: "Typography", icon: "🔤",
    fields: [
      { label: "Font family", type: "select", appearanceKey: "fontFamily", options: ["Inter", "Sora", "DM Sans", "System UI", "Georgia", "JetBrains Mono"] },
      { label: "Font size", type: "number", appearanceKey: "fontSize" },
      { label: "Font weight", type: "select", appearanceKey: "fontWeight", options: ["400", "500", "600", "700", "800"] },
      { label: "Line height", type: "number", appearanceKey: "lineHeight" },
    ],
  },
  {
    id: "colours", label: "Colours", icon: "🎨",
    fields: [
      { label: "Background", type: "color", appearanceKey: "bgColor" },
      { label: "Text", type: "color", appearanceKey: "textColor" },
      { label: "Hover background", type: "color", appearanceKey: "hoverBg" },
      { label: "Active background", type: "color", appearanceKey: "activeBg" },
      { label: "Border", type: "color", appearanceKey: "borderColor" },
    ],
  },
  {
    id: "dimensions", label: "Dimensions", icon: "📏",
    fields: [
      { label: "Navbar height", type: "number", appearanceKey: "height" },
      { label: "Menu width", type: "number", appearanceKey: "menuWidth" },
      { label: "Navbar padding", type: "number", appearanceKey: "padding" },
    ],
  },
  {
    id: "positioning", label: "Positioning", icon: "↔️",
    fields: [
      { label: "Menu alignment", type: "select", appearanceKey: "menuAlignment", options: ["Left", "Centred", "Full-width", "Aligned to item"] },
    ],
  },
  {
    id: "borders", label: "Borders", icon: "⬜",
    fields: [
      { label: "Radius", type: "number", appearanceKey: "borderRadius" },
      { label: "Width", type: "number", appearanceKey: "borderWidth" },
      { label: "Colour", type: "color", appearanceKey: "borderColor" },
    ],
  },
  {
    id: "shadows", label: "Shadows", icon: "🌑",
    fields: [
      { label: "Menu shadow", type: "toggle", appearanceKey: "menuShadow" },
      { label: "Intensity", type: "select", appearanceKey: "shadowIntensity", options: ["None", "Light", "Medium", "Strong"] },
      { label: "Blur", type: "number", appearanceKey: "shadowBlur" },
    ],
  },
  {
    id: "animation", label: "Animation", icon: "✨",
    fields: [
      { label: "Effect", type: "select", appearanceKey: "animationEffect", options: ["Fade", "Slide", "Scale", "None"] },
      { label: "Duration (ms)", type: "number", appearanceKey: "animationDuration" },
    ],
  },
  {
    id: "behaviour", label: "Behaviour", icon: "🖱️",
    fields: [
      { label: "Open on", type: "select", appearanceKey: "openOn", options: ["Hover", "Click"] },
      { label: "Open delay (ms)", type: "number", appearanceKey: "openDelay" },
      { label: "Close behaviour", type: "select", appearanceKey: "closeBehaviour", options: ["On mouse leave", "On outside click", "On item click"] },
    ],
  },
  {
    id: "mobilemenu", label: "Mobile menu", icon: "📲",
    fields: [
      { label: "Menu pattern", type: "select", appearanceKey: "mobileMenuPattern", options: ["Drawer", "Accordion", "Dropdown", "Fullscreen"] },
      { label: "Overflow", type: "select", appearanceKey: "overflowMode", options: ["Collapse", "Scroll", "Wrap"] },
    ],
  },
  {
    id: "sticky", label: "Sticky & scroll", icon: "📌",
    fields: [
      { label: "Mode", type: "select", appearanceKey: "stickyMode", options: ["None", "Sticky", "Fixed", "Hide on scroll", "Transparent to solid"] },
      { label: "Start transparent", type: "toggle", appearanceKey: "transparentInitial" },
    ],
  },
  {
    id: "megagrid", label: "Mega menu grid", icon: "▦",
    fields: [
      { label: "Grid columns", type: "number", appearanceKey: "megaGridColumns" },
      { label: "Grid gap (px)", type: "number", appearanceKey: "megaGridGap" },
      { label: "Column width (px)", type: "number", appearanceKey: "megaColumnWidth" },
    ],
  },
];

export const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "7px 10px",
  border: "1px solid #e5e7eb",
  borderRadius: 7,
  fontSize: 13,
  color: "#374151",
  outline: "none",
  boxSizing: "border-box",
  background: "#fff",
};

export const CATEGORY_META: Record<string, { group: string; icon: string; label: string }> = {
  themes: { group: "Design System", icon: "🖌️", label: "Theme Presets" },
  typography: { group: "Design System", icon: "🔤", label: "Typography" },
  colours: { group: "Design System", icon: "🎨", label: "Colours" },
  dimensions: { group: "Navbar", icon: "📐", label: "Layout" },
  positioning: { group: "Navbar", icon: "↔️", label: "Appearance" },
  borders: { group: "Navbar", icon: "⬜", label: "Borders" },
  shadows: { group: "Navbar", icon: "🌑", label: "Shadows" },
  behaviour: { group: "Responsive & Interaction", icon: "🖱️", label: "Behaviour" },
  mobilemenu: { group: "Responsive & Interaction", icon: "📲", label: "Mobile menu" },
  sticky: { group: "Responsive & Interaction", icon: "📌", label: "Sticky & scroll" },
  animation: { group: "Responsive & Interaction", icon: "✨", label: "Animation" },
  megagrid: { group: "Navbar", icon: "▦", label: "Mega menu grid" },
  accessibility: { group: "Advanced", icon: "♿", label: "Accessibility" },
  customcss: { group: "Advanced", icon: "</>", label: "Custom CSS" },
};
export const GROUP_ORDER = ["Design System", "Navbar", "Responsive & Interaction", "Advanced"];
