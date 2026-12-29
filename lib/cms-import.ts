import type { NavItem, DropdownChild } from "@/components/navbar-editor/types";

// ── CMS-agnostic navigation JSON schema ─────────────────────

export interface CmsNavNode {
  id?: string;
  title?: string;
  label?: string;
  url?: string;
  href?: string;
  slug?: string;
  path?: string;
  children?: CmsNavNode[];
  type?: string;
  isCta?: boolean;
  cta?: boolean;
}

export interface CmsNavDocument {
  items?: CmsNavNode[];
  menu?: CmsNavNode[];
  navigation?: CmsNavNode[];
  data?: { menu?: CmsNavNode[]; items?: CmsNavNode[] };
}

export type CmsAdapterId = "generic" | "wordpress" | "contentful" | "strapi" | "sanity";

export interface CmsAdapter {
  id: CmsAdapterId;
  name: string;
  detect: (doc: unknown) => boolean;
  extract: (doc: unknown) => CmsNavNode[];
}

const getLabel = (n: CmsNavNode): string => n.label ?? n.title ?? "Untitled";
const getHref = (n: CmsNavNode): string => {
  const raw = n.href ?? n.url ?? n.path ?? (n.slug ? `/${n.slug}` : "/");
  return raw.startsWith("/") || raw.startsWith("http") ? raw : `/${raw}`;
};

const nodeToNavItem = (n: CmsNavNode, idx: number): NavItem => {
  const id = n.id ?? `cms-${idx}-${Date.now()}`;
  const label = getLabel(n);
  const href = getHref(n);
  const isCta = n.isCta ?? n.cta ?? false;
  const children = n.children ?? [];

  if (children.length > 0 && (n.type === "dropdown" || n.type === "menu" || children.length > 0)) {
    const dropdownChildren: DropdownChild[] = children.map((c, i) => ({
      id: c.id ?? `cms-${idx}-${i}`,
      label: getLabel(c),
      href: getHref(c),
    }));
    return { id, label, href, type: "dropdown", children: dropdownChildren, ...(isCta ? { isCta: true } : {}) };
  }
  return { id, label, href, type: "link", ...(isCta ? { isCta: true } : {}) };
};

export const cmsAdapters: CmsAdapter[] = [
  {
    id: "wordpress",
    name: "WordPress REST API (wp-json menu)",
    detect: doc => {
      const items = (doc as { items?: unknown[] })?.items;
      return Array.isArray(items) && items.length > 0 && "title" in (items[0] as object ?? {});
    },
    extract: doc => ((doc as { items: CmsNavNode[] }).items ?? []) as CmsNavNode[],
  },
  {
    id: "contentful",
    name: "Contentful navigation entry",
    detect: doc => {
      const fields = (doc as { fields?: { items?: unknown } })?.fields;
      return !!fields && "items" in fields;
    },
    extract: doc => ((doc as { fields: { items: CmsNavNode[] } }).fields.items ?? []),
  },
  {
    id: "strapi",
    name: "Strapi collection response",
    detect: doc => Array.isArray(doc) && doc.length > 0 && "attributes" in (doc[0] as object),
    extract: doc => (doc as { attributes: { items?: CmsNavNode[] } }[]).map(d => d.attributes.items ?? []).flat(),
  },
  {
    id: "sanity",
    name: "Sanity projection (result array)",
    detect: doc => {
      const result = (doc as { result?: unknown[] })?.result;
      return Array.isArray(result) && result.length > 0;
    },
    extract: doc => ((doc as { result: CmsNavNode[] }).result ?? []),
  },
  {
    id: "generic",
    name: "Generic navigation JSON",
    detect: doc => {
      const d = doc as CmsNavDocument;
      return !!(d.items || d.menu || d.navigation || d.data?.menu || d.data?.items);
    },
    extract: doc => {
      const d = doc as CmsNavDocument;
      return d.items ?? d.menu ?? d.navigation ?? d.data?.menu ?? d.data?.items ?? [];
    },
  },
];

export function detectAdapter(doc: unknown): CmsAdapter {
  for (const a of cmsAdapters) {
    if (a.id !== "generic" && a.detect(doc)) return a;
  }
  return cmsAdapters[cmsAdapters.length - 1];
}

export function importCmsJson(raw: string): { items: NavItem[]; adapter: CmsAdapterId } {
  const doc = JSON.parse(raw);
  const adapter = detectAdapter(doc);
  const nodes = adapter.extract(doc);
  const items = nodes.map((n, i) => nodeToNavItem(n, i));
  return { items, adapter: adapter.id };
}

// ── Dynamic menu content (CMS-fed sections) ──────────────────

export interface DynamicSection {
  id: string;
  source: "cms";
  endpoint: string;
  label: string;
  fallbackItems: { label: string; href: string }[];
  loadingState: "skeleton" | "spinner" | "none";
  errorState: "fallback" | "hide" | "message";
}

export function dynamicSectionToNavItem(section: DynamicSection): NavItem {
  return {
    id: section.id,
    label: section.label,
    href: section.endpoint,
    type: "dropdown",
    children: section.fallbackItems.map((f, i) => ({ id: `${section.id}-${i}`, label: f.label, href: f.href })),
  };
}
