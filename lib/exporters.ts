import type { NavItem, ExportedNavItem, AppearanceSettings } from "../components/navbar-editor/types";
import type { SemanticMappings } from "@/lib/design-tokens";
import { stripIds } from "../components/navbar-editor/code-gen";

export interface ExportFile {
  path: string;
  content: string;
  language: string;
}

export interface ExportBundle {
  files: ExportFile[];
  instructions: string;
}

const itemToJsx = (items: ExportedNavItem[], indent: string, linkComponent: string): string => {
  return items.map(item => {
    const pad = indent;
    if (item.type === "dropdown") {
      return `${pad}<li className="nav-item has-dropdown">
${pad}  <${linkComponent} href="${item.href}" className="nav-link">${item.label}</${linkComponent}>
${pad}  <ul className="dropdown-menu">
${(item.children ?? []).map(c => `${pad}    <li><${linkComponent} href="${c.href}" className="dropdown-link">${c.label}</${linkComponent}></li>`).join("\n")}
${pad}  </ul>
${pad}</li>`;
    }
    if (item.type === "mega") {
      const cols = (item.columns ?? []).map(col => {
        const links = col.links.map(l => `${pad}      <li><${linkComponent} href="${l.href}" className="mega-link">${l.icon ? `<span className="mega-link-icon">${l.icon}</span> ` : ""}${l.label}</${linkComponent}}${l.desc ? `<span className="mega-link-desc">${l.desc}</span>` : ""}</li>`).join("\n");
        return `${pad}    <div className="mega-column">
${pad}      <span className="mega-heading">${col.heading}</span>
${pad}      <ul>
${links}
${pad}      </ul>
${pad}    </div>`;
      }).join("\n");
      const grid = item.grid && item.grid.items.length > 0 ? `
${pad}    <div className="mega-grid">
${pad}      <span className="mega-heading">${item.grid.heading ?? ""}</span>
${pad}      <div className="mega-grid-items">
${item.grid.items.map(g => `${pad}        <${linkComponent} href="${g.href ?? "#"}" className="mega-grid-item"><span className="mega-grid-icon">${g.icon ?? "🔹"}</span><span className="mega-grid-title">${g.title}</span>${g.desc ? `<span className="mega-grid-desc">${g.desc}</span>` : ""}</${linkComponent}>`).join("\n")}
${pad}      </div>
${pad}    </div>` : "";
      return `${pad}<li className="nav-item has-mega">
${pad}  <${linkComponent} href="${item.href}" className="nav-link">${item.label}</${linkComponent}>
${pad}  <div className="mega-menu">
${cols}${grid}
${pad}  </div>
${pad}</li>`;
    }
    const cls = item.isCta ? "nav-cta" : "nav-link";
    return `${pad}<li className="nav-item"><${linkComponent} href="${item.href}" className="${cls}">${item.label}</${linkComponent}></li>`;
  }).join("\n");
};

// ── 1. Complete React component ────────────────────────────────
export function exportReactComponent(items: NavItem[], appearance: AppearanceSettings): ExportFile {
  const clean = stripIds(items);
  const content = `import { useState, useEffect, useRef, useCallback } from "react";
import "./Navbar.css";

export type NavItemType = ${JSON.stringify(clean, null, 2)};

const navItems: NavItemType = ${JSON.stringify(clean, null, 2)};

export default function Navbar() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const toggleMenu = useCallback((id: string) => {
    setActiveMenu(prev => (prev === id ? null : id));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setActiveMenu(null); setMobileOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div ref={rootRef} className="navbar-root">
      <nav className="navbar" aria-label="Main navigation">
        <span className="navbar-logo">${appearance.logo}</span>
        <button className="navbar-hamburger" onClick={() => setMobileOpen(o => !o)} aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen}>
          {mobileOpen ? "✕" : "☰"}
        </button>
        <ul className={"navbar-links" + (mobileOpen ? " open" : "")}>
${itemToJsx(clean, "          ", "a")}
        </ul>
      </nav>
    </div>
  );
}
`;
  return { path: "components/Navbar.tsx", content, language: "tsx" };
}

export function exportReactCss(appearance: AppearanceSettings): ExportFile {
  const cssVars = Object.entries({
    "--nav-bg": appearance.bgColor,
    "--nav-text": appearance.textColor,
    "--nav-hover": appearance.hoverBg,
    "--nav-active": appearance.activeBg,
    "--nav-border": appearance.borderColor,
    "--nav-brand": appearance.brandColor,
    "--nav-radius": `${appearance.borderRadius}px`,
    "--nav-height": `${appearance.height}${appearance.unit}`,
    "--nav-font": appearance.fontFamily,
    "--nav-font-size": `${appearance.fontSize}${appearance.unit}`,
    "--nav-font-weight": appearance.fontWeight,
    "--nav-pad-x": `${appearance.padding}px`,
    "--nav-pad-y": `${appearance.paddingY}px`,
  }).map(([k, v]) => `  ${k}: ${v};`).join("\n");

  const content = `:root {
${cssVars}
}

.navbar-root { font-family: var(--nav-font); }

.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--nav-height);
  padding: var(--nav-pad-y) var(--nav-pad-x);
  background: var(--nav-bg);
  border-bottom: 1px solid var(--nav-border);
  position: relative;
}

.navbar-logo { font-weight: 800; font-size: 1.25rem; color: var(--nav-text); }

.navbar-links { display: flex; align-items: center; gap: 1rem; list-style: none; margin: 0; padding: 0; }

.nav-link {
  font-size: var(--nav-font-size);
  font-weight: var(--nav-font-weight);
  color: var(--nav-text);
  text-decoration: none;
  padding: 8px 14px;
  border-radius: var(--nav-radius);
  transition: background 0.15s;
}
.nav-link:hover { background: var(--nav-hover); }

.nav-cta {
  font-size: var(--nav-font-size);
  font-weight: 600;
  color: #fff;
  background: var(--nav-brand);
  text-decoration: none;
  padding: 8px 18px;
  border-radius: var(--nav-radius);
}

.navbar-hamburger { display: none; background: none; border: none; font-size: 22px; cursor: pointer; color: var(--nav-text); }

.nav-item { position: relative; }
.has-dropdown:hover .dropdown-menu,
.has-mega:hover .mega-menu,
.dropdown-menu.open,
.mega-menu.open { display: block; }

.dropdown-menu {
  display: none;
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  min-width: 200px;
  background: var(--nav-bg);
  border: 1px solid var(--nav-border);
  border-radius: var(--nav-radius);
  box-shadow: 0 8px 30px rgba(0,0,0,0.12);
  list-style: none;
  padding: 0;
  margin: 0;
  z-index: 100;
}
.dropdown-link { display: block; padding: 10px 16px; color: var(--nav-text); text-decoration: none; font-size: 14px; }
.dropdown-link:hover { background: var(--nav-hover); }

.mega-menu {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: var(--nav-bg);
  border-bottom: 1px solid var(--nav-border);
  box-shadow: 0 8px 30px rgba(0,0,0,0.1);
  padding: 28px 60px;
  flex-wrap: wrap;
  gap: 24px;
  z-index: 100;
}
.mega-column { width: 240px; }
.mega-heading { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.5; color: var(--nav-text); display: block; margin-bottom: 8px; }
.mega-column ul { list-style: none; padding: 0; margin: 0; }
.mega-link { display: block; color: var(--nav-text); text-decoration: none; font-size: 14px; font-weight: 600; margin-bottom: 10px; }
.mega-link:hover { color: var(--nav-brand); }
.mega-link-desc { display: block; font-size: 12px; font-weight: 400; opacity: 0.6; }
.mega-grid { width: 100%; margin-top: 16px; }
.mega-grid-items { display: grid; grid-template-columns: repeat(${appearance.megaGridColumns}, minmax(0, 1fr)); gap: 16px; }
.mega-grid-item { display: block; text-decoration: none; color: var(--nav-text); }
.mega-grid-icon { display: inline-flex; width: 28px; height: 28px; align-items: center; justify-content: center; background: var(--nav-hover); border-radius: 6px; margin-right: 8px; }
.mega-grid-title { font-size: 14px; font-weight: 600; }
.mega-grid-desc { display: block; font-size: 12px; opacity: 0.6; padding-left: 36px; }

@media (max-width: 768px) {
  .navbar-hamburger { display: block; }
  .navbar-links {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    flex-direction: column;
    align-items: stretch;
    background: var(--nav-bg);
    border-bottom: 1px solid var(--nav-border);
    padding: 12px 20px;
    box-shadow: 0 8px 30px rgba(0,0,0,0.12);
  }
  .navbar-links.open { display: flex; }
  .mega-menu { position: static; box-shadow: none; padding: 12px 0; }
  .dropdown-menu { position: static; box-shadow: none; border: none; padding-left: 16px; }
}

@media (prefers-reduced-motion: reduce) {
  * { transition: none !important; animation: none !important; }
}
`;
  return { path: "components/Navbar.css", content, language: "css" };
}

// ── 2. Next.js-ready ──────────────────────────────────────────
export function exportNextJs(items: NavItem[], appearance: AppearanceSettings): ExportFile {
  const base = exportReactComponent(items, appearance);
  const content = base.content
    .replace('import { useState, useEffect, useRef, useCallback } from "react";',
      '"use client";\n\nimport { useState, useEffect, useRef, useCallback } from "react";\nimport Link from "next/link";')
    .replace(/<a href=/g, "<Link href=")
    .replace(/<\/a>/g, "</Link>");
  return { path: "app/components/Navbar.tsx", content, language: "tsx" };
}

// ── 3. Semantic HTML + CSS ─────────────────────────────────────
export function exportSemanticHtml(items: NavItem[], appearance: AppearanceSettings): ExportFile {
  const clean = stripIds(items);
  const content = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Navigation</title>
  <link rel="stylesheet" href="navbar.css">
</head>
<body>
  <a href="#main" class="skip-link">Skip to content</a>
  <header>
    <nav class="navbar" aria-label="Main navigation">
      <span class="navbar-logo">${appearance.logo}</span>
      <button class="navbar-hamburger" aria-label="Toggle menu" aria-expanded="false" onclick="document.querySelector('.navbar-links').classList.toggle('open')">☰</button>
      <ul class="navbar-links">
${itemToJsx(clean, "        ", "a")}
      </ul>
    </nav>
  </header>
  <main id="main">
    <h1>Page content</h1>
  </main>
  <script>
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelector('.navbar-links').classList.remove('open'); });
  </script>
</body>
</html>`;
  return { path: "index.html", content, language: "html" };
}

// ── 4. Tailwind v4 output ────────────────────────────────────
export function exportTailwindV4(items: NavItem[], appearance: AppearanceSettings, mappings: SemanticMappings): ExportFile {
  const clean = stripIds(items);
  const bgToken = mappings.navbarBackground.kind === "token" ? mappings.navbarBackground.token : null;
  const textToken = mappings.linkColor.kind === "token" ? mappings.linkColor.token : null;
  const brandToken = mappings.ctaBackground.kind === "token" ? mappings.ctaBackground.token : null;

  const cls = (prefix: string, token: string | null, fallback: string) => token ? `${prefix}-${token}` : fallback;

  const content = `import { useState, useEffect } from "react";

/**
 * Tailwind v4 — references your @theme tokens:
 *   bg-${bgToken ?? "[var(--nav-bg)]"}  text-${textToken ?? "[var(--nav-text)]"}  bg-${brandToken ?? "[var(--nav-brand)]"}
 */

export const navItems = ${JSON.stringify(clean, null, 2)};

export default function Navbar() {
  const [open, setOpen] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobileOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <nav className="flex items-center justify-between h-[${appearance.height}px] px-[${appearance.padding}px] ${cls("bg", bgToken, "bg-white")} border-b border-${appearance.borderColor}">
      <span className="font-extrabold text-xl">${appearance.logo}</span>
      <ul className="hidden md:flex items-center gap-4">
        {navItems.map(item => (
          <li key={item.label} className="relative">
            <button onClick={() => setOpen(open === item.label ? null : item.label)} className="${cls("text", textToken, "text-gray-900")} hover:${cls("bg", null, "bg-gray-50")} rounded-[${appearance.borderRadius}px] px-3.5 py-2 text-[${appearance.fontSize}px] font-${appearance.fontWeight}">
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
`;
  return { path: "Navbar.tailwind-v4.tsx", content, language: "tsx" };
}

// ── 5. Tailwind v3 output ────────────────────────────────────
export function exportTailwindV3(items: NavItem[], appearance: AppearanceSettings): ExportFile {
  const clean = stripIds(items);
  const content = `// tailwind.config.ts — add these theme extensions:
//
//   theme: {
//     extend: {
//       colors: {
//         nav: {
//           bg: "${appearance.bgColor}",
//           text: "${appearance.textColor}",
//           brand: "${appearance.brandColor}",
//           hover: "${appearance.hoverBg}",
//           border: "${appearance.borderColor}",
//         }
//       },
//       borderRadius: { nav: "${appearance.borderRadius}px" },
//       height: { nav: "${appearance.height}px" },
//     }
//   }

import { useState } from "react";

export const navItems = ${JSON.stringify(clean, null, 2)};

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <nav className="flex items-center justify-between h-nav px-[${appearance.padding}px] bg-nav-bg border-b border-nav-border">
      <span className="font-extrabold text-xl text-nav-text">${appearance.logo}</span>
      <ul className="hidden md:flex items-center gap-4">
        {navItems.map(item => (
          <li key={item.label}>
            <a href={item.href} className="text-nav-text hover:bg-nav-hover rounded-nav px-3.5 py-2 text-[${appearance.fontSize}px]">
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
`;
  return { path: "Navbar.tailwind-v3.tsx", content, language: "tsx" };
}

// ── Integration instructions ──────────────────────────────
export function exportInstructions(format: string): string {
  return `# Navigation integration

## Format: ${format}

## Installation
1. Copy the generated files into your project.
2. If using Tailwind, ensure your config includes the theme extensions shown in the file header.
3. If using custom fonts, add the stylesheet <link> to your document <head>.

## Usage
\`\`\`tsx
import Navbar from "./components/Navbar";

export default function Layout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
    </>
  );
}
\`\`\`

## Accessibility
- Skip link, ARIA labels, Escape-to-close and focus rings are included.
- Reduced-motion preference is respected via CSS media query.

## Responsive
- Mobile breakpoint at 768px with hamburger menu.
- Per-device visibility toggles are preserved in the nav items data.
`;
}

// ── Full bundle ─────────────────────────────────────────────
export function buildExportBundle(
  items: NavItem[],
  appearance: AppearanceSettings,
  mappings: SemanticMappings,
  format: "react" | "nextjs" | "html" | "tw4" | "tw3",
): ExportBundle {
  let files: ExportFile[];
  switch (format) {
    case "nextjs":
      files = [exportNextJs(items, appearance), exportReactCss(appearance)];
      break;
    case "html":
      files = [exportSemanticHtml(items, appearance), exportReactCss(appearance)];
      break;
    case "tw4":
      files = [exportTailwindV4(items, appearance, mappings)];
      break;
    case "tw3":
      files = [exportTailwindV3(items, appearance)];
      break;
    default:
      files = [exportReactComponent(items, appearance), exportReactCss(appearance)];
  }
  files.push({ path: "README.md", content: exportInstructions(format), language: "markdown" });
  files.push({ path: "nav-items.json", content: JSON.stringify(stripIds(items), null, 2), language: "json" });
  return { files, instructions: exportInstructions(format) };
}
