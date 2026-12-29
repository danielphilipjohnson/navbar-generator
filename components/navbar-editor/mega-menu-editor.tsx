import type * as React from "react";
import { useState } from "react";
import type { MegaMenuEditorProps, MegaMenuColumn, MegaMenuLink, MegaMenuFeatured, MegaMenuGrid, MegaMenuGridItem, MegaNavItem } from "./types";
import { InlineField } from "./inline-field";

export function MegaMenuEditor({ item, onUpdate, onBack }: MegaMenuEditorProps) {
  const columns = item.columns || [];
  const [collapsedCols, setCollapsedCols] = useState<Record<number, boolean>>({});
  const [gridOpen, setGridOpen] = useState(true);
  const [featuredOpen, setFeaturedOpen] = useState(true);

  const updateColumn = (ci: number, field: keyof MegaMenuColumn, val: string) => {
    const updated = columns.map((c, i) => i === ci ? { ...c, [field]: val } : c);
    onUpdate({ ...item, columns: updated });
  };

  const updateLink = (ci: number, li: number, field: keyof MegaMenuLink, val: string) => {
    const updated = columns.map((c, i) => 
      i === ci 
        ? { ...c, links: c.links.map((l, j) => j === li ? { ...l, [field]: val } : l) }
        : c
    );
    onUpdate({ ...item, columns: updated });
  };

  const removeLink = (ci: number, li: number) => {
    const updated = columns.map((c, i) => 
      i === ci ? { ...c, links: c.links.filter((_, j) => j !== li) } : c
    );
    onUpdate({ ...item, columns: updated });
  };

  const addLink = (ci: number) => {
    const updated = columns.map((c, i) => 
      i === ci 
        ? { ...c, links: [...c.links, { label: "New Link", href: "/new", desc: "" }] }
        : c
    );
    onUpdate({ ...item, columns: updated });
  };

  const removeColumn = (ci: number) => onUpdate({ ...item, columns: columns.filter((_, i) => i !== ci) });

  const addColumn = () => onUpdate({
    ...item,
    columns: [...columns, { heading: "New Section", links: [{ label: "Link", href: "/link", desc: "" }] }]
  });

  const setFeatured = (field: keyof MegaMenuFeatured, val: string) => {
    onUpdate({ ...item, featured: { ...item.featured, [field]: val } as MegaMenuFeatured });
  };
  const addFeatured = () => onUpdate({
    ...item,
    featured: { badge: "New!", image: "", title: "Featured", desc: "", ctaLabel: "Learn more", ctaHref: "/", bg: "linear-gradient(135deg,#6366f1,#8b5cf6)" }
  });
  const removeFeatured = () => {
    const rest = { ...item } as Partial<MegaNavItem>;
    delete rest.featured;
    onUpdate(rest as MegaNavItem);
  };

  const setGrid = (grid: MegaMenuGrid) => onUpdate({ ...item, grid });
  const addGrid = () => onUpdate({
    ...item,
    grid: { heading: "Products", items: [{ icon: "🚀", title: "New item", desc: "", href: "/" }] }
  });
  const removeGrid = () => {
    const rest = { ...item } as Partial<MegaNavItem>;
    delete rest.grid;
    onUpdate(rest as MegaNavItem);
  };
  const updateGridItem = (gi: number, field: keyof MegaMenuGridItem, val: string) => {
    const items = (item.grid?.items || []).map((g, i) => (i === gi ? { ...g, [field]: val } : g));
    if (item.grid) setGrid({ ...item.grid, items });
  };
  const addGridItem = () => {
    if (!item.grid) return;
    setGrid({ ...item.grid, items: [...item.grid.items, { icon: "", title: "New item", desc: "", href: "/" }] });
  };
  const removeGridItem = (gi: number) => {
    if (!item.grid) return;
    setGrid({ ...item.grid, items: item.grid.items.filter((_, i) => i !== gi) });
  };

  return (
    <div>
      {onBack && (
        <button
          onClick={onBack}
          className="bg-transparent border-none cursor-pointer text-[12px] text-indigo-500 font-bold pb-3 flex items-center gap-1 hover:text-indigo-600 transition-colors"
        >
          ← Back
        </button>
      )}
      <div className="text-sm font-bold text-gray-900 mb-0.5">⊞ {item.label}</div>
      <div className="text-[11px] text-gray-400 mb-3.5">Mega menu columns & links</div>

      {columns.map((col, ci) => (
        <div key={ci} className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 pb-2 mb-3 transition-colors">
          {/* Column header */}
          <div className="flex items-center gap-2 mb-2.5">
            <button
              onClick={() => setCollapsedCols(prev => ({ ...prev, [ci]: !prev[ci] }))}
              title={collapsedCols[ci] ? "Expand column" : "Collapse column"}
              className="bg-transparent border-none cursor-pointer text-gray-400 text-xs w-4 shrink-0 self-start mt-1 hover:text-gray-600 transition-colors"
            >
              {collapsedCols[ci] ? "▸" : "▾"}
            </button>
            <div className="flex-1">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Column Heading</div>
              <input
                value={col.heading}
                onChange={e => updateColumn(ci, "heading", e.target.value)}
                className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm font-bold text-gray-900 outline-none bg-white focus:border-indigo-300 transition-colors"
              />
              <div className="mt-2">
                <InlineField label="Icon" value={col.icon || ""} onChange={v => updateColumn(ci, "icon", v)} placeholder="Emoji shown left of heading (optional)" />
                <InlineField label="Description" value={col.desc || ""} onChange={v => updateColumn(ci, "desc", v)} placeholder="Text under the heading (optional)" />
              </div>
            </div>
            <button 
              onClick={() => removeColumn(ci)} 
              className="bg-transparent border-none cursor-pointer text-red-300 text-lg mt-4 flex-shrink-0 hover:text-red-400 transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Links */}
          {!collapsedCols[ci] && col.links.map((link, li) => (
            <div key={li} className="bg-white border border-indigo-50 rounded-lg p-2.5 mb-1.5 shadow-sm transition-colors">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">Link {li + 1}</span>
                <button 
                  onClick={() => removeLink(ci, li)} 
                  className="bg-transparent border-none cursor-pointer text-red-300 text-[12px] hover:text-red-400 transition-colors"
                >
                  ✕
                </button>
              </div>
              <InlineField label="Label" value={link.label} onChange={v => updateLink(ci, li, "label", v)} placeholder="Link label" />
              <InlineField label="URL" value={link.href} onChange={v => updateLink(ci, li, "href", v)} placeholder="/path" />
              <InlineField label="Description" value={link.desc || ""} onChange={v => updateLink(ci, li, "desc", v)} placeholder="Short description (optional)" />
              <InlineField label="Icon" value={link.icon || ""} onChange={v => updateLink(ci, li, "icon", v)} placeholder="Emoji or icon (optional)" />
            </div>
          ))}

          {!collapsedCols[ci] && (
            <>
              <button
                onClick={() => addLink(ci)}
                className="w-full py-1.5 border border-dashed border-indigo-200 rounded-lg bg-transparent text-indigo-400 text-[12px] font-semibold cursor-pointer mt-1 hover:bg-white hover:border-indigo-300 transition-all"
              >
                + Add Link
              </button>
              <button
                onClick={() => removeColumn(ci)}
                className="w-full py-1.5 border border-dashed border-red-200 rounded-lg bg-transparent text-red-400 text-[12px] font-semibold cursor-pointer mt-2 mb-1 hover:bg-red-50 hover:border-red-300 transition-all"
              >
                ✕ Remove column
              </button>
            </>
          )}
        </div>
      ))}

      <button
        onClick={addColumn}
        className="w-full py-2 border border-dashed border-indigo-300 rounded-xl bg-transparent text-indigo-500 text-sm font-semibold cursor-pointer hover:bg-indigo-50/50 hover:border-indigo-400 transition-all"
      >
        + Add Column
      </button>

      {/* Icon grid */}
      <div className="mt-4 border-t border-indigo-100 pt-3">
        <button
          onClick={() => setGridOpen(o => !o)}
          className="w-full flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 bg-transparent border-none cursor-pointer text-left hover:text-gray-600 transition-colors"
        >
          <span>{gridOpen ? "▾" : "▸"}</span> Icon grid
        </button>
        {gridOpen && (item.grid ? (
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 pb-1">
            <InlineField label="Grid heading" value={item.grid.heading || ""} onChange={v => setGrid({ heading: v, items: item.grid?.items || [] })} placeholder="e.g. Products (optional)" />
            {(item.grid.items || []).map((g, gi) => (
              <div key={gi} className="bg-white border border-indigo-50 rounded-lg p-2.5 mb-1.5 shadow-sm">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">Item {gi + 1}</span>
                  <button
                    onClick={() => removeGridItem(gi)}
                    className="bg-transparent border-none cursor-pointer text-red-300 text-[12px] hover:text-red-400 transition-colors"
                  >
                    ✕
                  </button>
                </div>
                <InlineField label="Icon" value={g.icon || ""} onChange={v => updateGridItem(gi, "icon", v)} placeholder="Emoji (optional)" />
                <InlineField label="Title" value={g.title} onChange={v => updateGridItem(gi, "title", v)} placeholder="Item title" />
                <InlineField label="Description" value={g.desc || ""} onChange={v => updateGridItem(gi, "desc", v)} placeholder="Short description (optional)" />
                <InlineField label="URL" value={g.href || ""} onChange={v => updateGridItem(gi, "href", v)} placeholder="/path (optional)" />
              </div>
            ))}
            <button
              onClick={addGridItem}
              className="w-full py-1.5 border border-dashed border-indigo-200 rounded-lg bg-transparent text-indigo-400 text-[12px] font-semibold cursor-pointer mt-1 hover:bg-white hover:border-indigo-300 transition-all"
            >
              + Add item
            </button>
            <button
              onClick={removeGrid}
              className="bg-transparent border-none cursor-pointer text-red-300 text-xs font-semibold hover:text-red-400 transition-colors pb-2 pt-2"
            >
              ✕ Remove icon grid
            </button>
          </div>
        ) : (
          <button
            onClick={addGrid}
            className="w-full py-2 border border-dashed border-indigo-200 rounded-lg bg-transparent text-indigo-500 text-sm font-semibold cursor-pointer hover:bg-indigo-50/50 hover:border-indigo-300 transition-all"
          >
            + Add icon grid
          </button>
        ))}
      </div>

      {/* Featured card */}
      <div className="mt-4 border-t border-indigo-100 pt-3">
        <button
          onClick={() => setFeaturedOpen(o => !o)}
          className="w-full flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 bg-transparent border-none cursor-pointer text-left hover:text-gray-600 transition-colors"
        >
          <span>{featuredOpen ? "▾" : "▸"}</span> Featured card (right side)
        </button>
        {featuredOpen && (item.featured ? (
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 pb-1">
            <InlineField label="Badge" value={item.featured.badge || ""} onChange={v => setFeatured("badge", v)} placeholder="e.g. New!" />
            <InlineField label="Image URL" value={item.featured.image || ""} onChange={v => setFeatured("image", v)} placeholder="https://… (optional)" />
            <InlineField label="Title" value={item.featured.title} onChange={v => setFeatured("title", v)} placeholder="Card title" />
            <InlineField label="Description" value={item.featured.desc || ""} onChange={v => setFeatured("desc", v)} placeholder="Card description (optional)" />
            <InlineField label="Button label" value={item.featured.ctaLabel || ""} onChange={v => setFeatured("ctaLabel", v)} placeholder="e.g. Learn more" />
            <InlineField label="Button URL" value={item.featured.ctaHref || ""} onChange={v => setFeatured("ctaHref", v)} placeholder="/path" />
            <InlineField label="Background" value={item.featured.bg || ""} onChange={v => setFeatured("bg", v)} placeholder="CSS color or gradient" />
            <button
              onClick={removeFeatured}
              className="bg-transparent border-none cursor-pointer text-red-300 text-xs font-semibold hover:text-red-400 transition-colors pb-2"
            >
              ✕ Remove featured card
            </button>
          </div>
        ) : (
          <button
            onClick={addFeatured}
            className="w-full py-2 border border-dashed border-indigo-200 rounded-lg bg-transparent text-indigo-500 text-sm font-semibold cursor-pointer hover:bg-indigo-50/50 hover:border-indigo-300 transition-all"
          >
            + Add featured card
          </button>
        ))}
      </div>
    </div>
  );
}
