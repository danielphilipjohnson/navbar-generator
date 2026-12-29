import type { NavItem, ExportedNavItem, AppearanceSettings } from "./types";
import { tokenClass, type SemanticMappings } from "@/lib/design-tokens";


const omit = <T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> => {
  const result = { ...obj };
  keys.forEach(key => delete result[key]);
  return result;
};

export const stripIds = (items: NavItem[]): ExportedNavItem[] => {
  return items.map(item => {
    if (item.type === 'dropdown') {
      const rest = omit(item, ['id']);
      return {
        ...rest,
        children: (item.children ?? []).map(c => omit(c, ['id']))
      };
    }
    return omit(item, ['id']);
  }) as ExportedNavItem[];
};

const TAILWIND_SPACING = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96];

const pxToTailwind = (px: number, axis: "p" | "px" | "py" | "m" = "p") => {
  const match = TAILWIND_SPACING.find(v => v === px);
  return match !== undefined ? `${axis}-${match}` : `${axis}-[${px}px]`;
};

export const generateNavCode = (items: NavItem[], appearance: AppearanceSettings, mappings: SemanticMappings) => {
  const cleanItems = stripIds(items);
  const itemsJson = JSON.stringify(cleanItems, null, 2);
  const mappingsJson = JSON.stringify(mappings, null, 2);
  const semanticClasses = [
    tokenClass("bg", mappings.navbarBackground),
    tokenClass("text", mappings.linkColor),
    tokenClass("hover", mappings.linkHover),
    tokenClass("bg", mappings.ctaBackground),
    tokenClass("text", mappings.ctaText),
    tokenClass("bg", mappings.menuSurface),
    tokenClass("border", mappings.borderColor),
    tokenClass("rounded", mappings.borderRadius),
    tokenClass("shadow", mappings.menuShadow),
  ].filter(Boolean).join(" ");
  const navClass = [
    pxToTailwind(appearance.padding, "px"),
    appearance.paddingY ? pxToTailwind(appearance.paddingY, "py") : null,
    appearance.margin ? pxToTailwind(appearance.margin, "m") : null,
  ].filter(Boolean).join(" ");
  const appearanceJson = JSON.stringify(appearance, null, 2);
  return `/**
 * Navigation Configuration
 * Copy this into your Next.js project.
 * Navbar spacing uses Tailwind classes: nav container gets "${navClass}".
 */

export const navContainerClass = "${navClass}";

export const navAppearance = ${appearanceJson};

// Semantic classes reference the imported design tokens by name, so the
// exported navbar adapts automatically when the design system changes.
export const navSemanticClasses = "${semanticClasses}";
export const navTokenMappings = ${mappingsJson};

export const navItems = ${itemsJson};

export type NavItem = {
  label: string;
  href: string;
  type: "link" | "dropdown" | "mega";
  isCta?: boolean;
  visibleOnMobile?: boolean;
  visibleOnTablet?: boolean;
  children?: { label: string; href: string }[];
  columns?: {
    heading: string;
    desc?: string;
    icon?: string;
    type?: "links" | "rich" | "feature" | "editorial" | "product" | "blank";
    links: { label: string; href: string; desc?: string; icon?: string }[];
    feature?: {
      badge?: string;
      image?: string;
      title: string;
      desc?: string;
      ctaLabel?: string;
      ctaHref?: string;
      bg?: string;
    };
  }[];
  featured?: {
    badge?: string;
    image?: string;
    title: string;
    desc?: string;
    ctaLabel?: string;
    ctaHref?: string;
    bg?: string;
  };
  grid?: {
    heading?: string;
    items: { icon?: string; title: string; desc?: string; href?: string }[];
  };
};`;
};
