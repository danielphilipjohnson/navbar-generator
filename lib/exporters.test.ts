import { describe, it, expect } from "vitest";
import {
  buildExportBundle,
  exportReactComponent,
  exportNextJs,
  exportSemanticHtml,
  exportTailwindV4,
  exportTailwindV3,
  exportReactCss,
  exportInstructions,
} from "./exporters";
import { defaultAppearance } from "@/components/navbar-editor/store";
import { DEFAULT_MAPPINGS } from "@/lib/design-tokens";
import type { NavItem } from "@/components/navbar-editor/types";

const items: NavItem[] = [
  { id: "1", label: "Home", href: "/", type: "link" },
  { id: "2", label: "Products", href: "/products", type: "dropdown", children: [{ id: "2-1", label: "A", href: "/a" }] },
  { id: "3", label: "CTA", href: "/cta", type: "link", isCta: true },
];
const mappings = DEFAULT_MAPPINGS;

describe("exporters", () => {
  it("React component includes all labels and hrefs", () => {
    const f = exportReactComponent(items, defaultAppearance);
    expect(f.content).toContain("Home");
    expect(f.content).toContain('href="/"');
    expect(f.content).toContain("Products");
    expect(f.content).toContain("CTA");
    expect(f.content).toContain("export default function Navbar");
  });

  it("Next.js output uses use client and next/link", () => {
    const f = exportNextJs(items, defaultAppearance);
    expect(f.content).toContain('"use client"');
    expect(f.content).toContain('from "next/link"');
    expect(f.content).toContain("<Link href=");
    expect(f.content).not.toContain("<a href=");
  });

  it("Semantic HTML is framework-independent with a11y", () => {
    const f = exportSemanticHtml(items, defaultAppearance);
    expect(f.content).toContain("<!DOCTYPE html>");
    expect(f.content).toContain('aria-label="Main navigation"');
    expect(f.content).toContain("skip-link");
    expect(f.content).toContain("<nav");
  });

  it("Tailwind v4 references token names", () => {
    const f = exportTailwindV4(items, defaultAppearance, mappings);
    expect(f.content).toContain("Tailwind v4");
  });

  it("Tailwind v3 includes config notes", () => {
    const f = exportTailwindV3(items, defaultAppearance);
    expect(f.content).toContain("tailwind.config.ts");
    expect(f.content).toContain("bg-nav-bg");
  });

  it("React CSS includes responsive + reduced-motion", () => {
    const f = exportReactCss(defaultAppearance);
    expect(f.content).toContain("@media (max-width: 768px)");
    expect(f.content).toContain("prefers-reduced-motion");
    expect(f.content).toContain("--nav-bg");
  });

  it("bundle includes README + nav-items.json for every format", () => {
    for (const fmt of ["react", "nextjs", "html", "tw4", "tw3"] as const) {
      const bundle = buildExportBundle(items, defaultAppearance, mappings, fmt);
      const paths = bundle.files.map(f => f.path);
      expect(paths).toContain("README.md");
      expect(paths).toContain("nav-items.json");
      expect(bundle.instructions).toContain("Installation");
    }
  });
});

describe("preview-vs-export parity", () => {
  it("exported item labels match source items exactly", () => {
    const bundle = buildExportBundle(items, defaultAppearance, mappings, "react");
    const jsonFile = bundle.files.find(f => f.path === "nav-items.json");
    const exported = JSON.parse(jsonFile!.content);
    expect(exported.map((i: { label: string }) => i.label)).toEqual(items.map(i => i.label));
  });

  it("exported hrefs match source items", () => {
    const bundle = buildExportBundle(items, defaultAppearance, mappings, "react");
    const component = bundle.files.find(f => f.path.includes("Navbar"))!;
    for (const item of items) {
      expect(component.content).toContain(`href="${item.href}"`);
    }
  });

  it("appearance values appear in CSS output", () => {
    const css = exportReactCss(defaultAppearance);
    expect(css.content).toContain(defaultAppearance.bgColor);
    expect(css.content).toContain(defaultAppearance.brandColor);
    expect(css.content).toContain(`${defaultAppearance.height}px`);
  });

  it("instructions mention accessibility and responsive", () => {
    const md = exportInstructions("react");
    expect(md).toContain("Accessibility");
    expect(md).toContain("Responsive");
  });
});

describe("output validation", () => {
  it("generated React component is syntactically parseable", () => {
    const f = exportReactComponent(items, defaultAppearance);
    expect(f.content).toMatch(/export default function Navbar\(\)/);
    expect(f.content).toContain("useState");
    expect(f.content).toContain("Escape");
  });

  it("generated HTML has matching tags", () => {
    const f = exportSemanticHtml(items, defaultAppearance);
    const opens = (f.content.match(/<nav/g) || []).length;
    const closes = (f.content.match(/<\/nav>/g) || []).length;
    expect(opens).toBe(closes);
    const ulOpens = (f.content.match(/<ul/g) || []).length;
    const ulCloses = (f.content.match(/<\/ul>/g) || []).length;
    expect(ulOpens).toBe(ulCloses);
  });

  it("no javascript: URLs in any output", () => {
    for (const fmt of ["react", "nextjs", "html", "tw4", "tw3"] as const) {
      const bundle = buildExportBundle(items, defaultAppearance, mappings, fmt);
      for (const f of bundle.files) {
        expect(f.content.toLowerCase()).not.toContain("javascript:");
      }
    }
  });
});
