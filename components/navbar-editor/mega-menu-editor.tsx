import { useEffect, useRef, useState } from "react";
import {
  List, ListTree, Image as ImageIcon, Newspaper, Package, SquareDashed,
  Columns3, ChevronDown, ChevronRight, ArrowUp, ArrowDown, X, ArrowLeft, RotateCcw,
  type LucideIcon,
} from "lucide-react";
import type { MegaMenuEditorProps, MegaMenuColumn, MegaMenuColumnType, MegaMenuLink, MegaMenuFeatured, MegaMenuGrid, MegaMenuGridItem, MegaNavItem, SubSelection, AppearanceSettings } from "./types";
import { InlineField } from "./inline-field";
import { Tooltip } from "./tooltip";
import { subSelectionEquals, defaultAppearance } from "./store";

const COLUMN_TYPES: { type: MegaMenuColumnType; icon: LucideIcon; name: string; desc: string }[] = [
  { type: "links", icon: List, name: "Link group", desc: "Traditional navigation links" },
  { type: "rich", icon: ListTree, name: "Rich links", desc: "Icons and descriptions" },
  { type: "feature", icon: ImageIcon, name: "Featured content", desc: "Promotional image and CTA" },
  { type: "editorial", icon: Newspaper, name: "Editorial", desc: "Featured article or resource" },
  { type: "product", icon: Package, name: "Product", desc: "Product highlight card" },
  { type: "blank", icon: SquareDashed, name: "Blank column", desc: "Empty column" },
];

const FEATURE_TYPES: MegaMenuColumnType[] = ["feature", "editorial", "product"];

function subKey(s: SubSelection): string {
  switch (s.kind) {
    case "column": return `column:${s.columnIndex}`;
    case "link": return `link:${s.columnIndex}:${s.linkIndex}`;
    case "grid-item": return `grid:${s.gridIndex}`;
    case "featured": return "featured";
    case "child": return `child:${s.childId}`;
  }
}

const LAYOUT_FIELDS: { key: "megaGridColumns" | "megaGridGap" | "megaColumnWidth"; label: string; min: number }[] = [
  { key: "megaGridColumns", label: "Grid columns", min: 1 },
  { key: "megaGridGap", label: "Grid gap (px)", min: 0 },
  { key: "megaColumnWidth", label: "Column width (px)", min: 0 },
];

export function MegaMenuEditor({ item, onUpdate, onBack, selectedSub, onSelectSub, appearance, onAppearanceField }: MegaMenuEditorProps) {
  const columns = item.columns || [];
  const [collapsedCols, setCollapsedCols] = useState<Record<number, boolean>>({});
  const [gridOpen, setGridOpen] = useState(true);
  const [featuredOpen, setFeaturedOpen] = useState(true);
  const [layoutOpen, setLayoutOpen] = useState(true);
  const [showColPicker, setShowColPicker] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const [prevSub, setPrevSub] = useState(selectedSub);
  if (selectedSub !== prevSub) {
    setPrevSub(selectedSub);
    if (selectedSub) {
      if (selectedSub.kind === "column" || selectedSub.kind === "link") {
        const ci = selectedSub.columnIndex;
        setCollapsedCols(prev => (prev[ci] ? { ...prev, [ci]: false } : prev));
      }
      if (selectedSub.kind === "grid-item") setGridOpen(true);
      if (selectedSub.kind === "featured") setFeaturedOpen(true);
    }
  }

  useEffect(() => {
    if (!selectedSub) return;
    rootRef.current?.querySelector(`[data-sub-key="${subKey(selectedSub)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selectedSub]);

  const isSub = (s: SubSelection) => subSelectionEquals(selectedSub, s);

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

  const moveColumn = (ci: number, dir: -1 | 1) => {
    const target = ci + dir;
    if (target < 0 || target >= columns.length) return;
    const updated = [...columns];
    [updated[ci], updated[target]] = [updated[target], updated[ci]];
    onUpdate({ ...item, columns: updated });
  };

  const moveLink = (ci: number, li: number, dir: -1 | 1) => {
    const col = columns[ci];
    const target = li + dir;
    if (target < 0 || target >= col.links.length) return;
    const updated = columns.map((c, i) => {
      if (i !== ci) return c;
      const links = [...c.links];
      [links[li], links[target]] = [links[target], links[li]];
      return { ...c, links };
    });
    onUpdate({ ...item, columns: updated });
  };

  const addColumn = (type: MegaMenuColumnType = "links") => {
    const base = { heading: "New Section", type, links: type === "blank" ? [] : [{ label: "Link", href: "/link", desc: "" }] };
    onUpdate({
      ...item,
      columns: [...columns, FEATURE_TYPES.includes(type) ? { ...base, feature: { badge: "New!", title: "Featured", desc: "", ctaLabel: "Learn more", ctaHref: "/", bg: "linear-gradient(135deg,#6366f1,#8b5cf6)" } } : base]
    });
    setShowColPicker(false);
  };

  const setColumnType = (ci: number, type: MegaMenuColumnType) => {
    const updated = columns.map((c, i) => {
      if (i !== ci) return c;
      const next: MegaMenuColumn = { ...c, type };
      if (FEATURE_TYPES.includes(type) && !next.feature) {
        next.feature = { badge: "New!", title: "Featured", desc: "", ctaLabel: "Learn more", ctaHref: "/", bg: "linear-gradient(135deg,#6366f1,#8b5cf6)" };
      }
      return next;
    });
    onUpdate({ ...item, columns: updated });
  };

  const setColFeature = (ci: number, field: keyof MegaMenuFeatured, val: string) => {
    const updated = columns.map((c, i) => i === ci ? { ...c, feature: { ...c.feature, [field]: val } as MegaMenuFeatured } : c);
    onUpdate({ ...item, columns: updated });
  };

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
    <div ref={rootRef}>
      {onBack && (
        <button
          onClick={onBack}
          className="bg-transparent border-none cursor-pointer text-[12px] text-indigo-500 font-bold pb-3 flex items-center gap-1 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft size={12} /> Back
        </button>
      )}
      <div className="text-sm font-bold text-gray-900 mb-0.5 flex items-center gap-1.5"><Columns3 size={14} className="text-indigo-400" /> {item.label}</div>
      <div className="text-[11px] text-gray-400 mb-3.5">Mega menu columns & links</div>

      {columns.map((col, ci) => {
        const colSub: SubSelection = { kind: "column", columnIndex: ci };
        const colSelected = isSub(colSub);
        return (
          <div
            key={ci}
            data-sub-key={`column:${ci}`}
            onClick={() => onSelectSub?.(colSub)}
            className="bg-indigo-50/50 border rounded-xl p-3 pb-2 mb-3 transition-colors cursor-pointer"
            style={colSelected ? { borderColor: "#6366f1", boxShadow: "0 0 0 1px #6366f1" } : { borderColor: "#e0e7ff" }}
          >
            {/* Column header */}
            <div className="flex items-center gap-2 mb-2.5">
              <button
                onClick={e => { e.stopPropagation(); setCollapsedCols(prev => ({ ...prev, [ci]: !prev[ci] })); }}
                title={collapsedCols[ci] ? "Expand column" : "Collapse column"}
                className="bg-transparent border-none cursor-pointer text-gray-400 w-4 shrink-0 self-start mt-1 hover:text-gray-600 transition-colors flex items-center"
              >
                {collapsedCols[ci] ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
              </button>
              <div className="flex-1">
                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Column Heading</div>
                <input
                  value={col.heading}
                  onChange={e => updateColumn(ci, "heading", e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm font-bold text-gray-900 outline-none bg-white focus:border-indigo-300 transition-colors"
                />
                <div className="mt-2">
                  <div className="mb-2">
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Column type</div>
                    <select
                      value={col.type || "links"}
                      onChange={e => setColumnType(ci, e.target.value as MegaMenuColumnType)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm text-gray-900 outline-none bg-white focus:border-indigo-300 transition-colors"
                    >
                      {COLUMN_TYPES.map(t => <option key={t.type} value={t.type}>{t.name}</option>)}
                    </select>
                  </div>
                  <InlineField label="Icon" value={col.icon || ""} onChange={v => updateColumn(ci, "icon", v)} placeholder="Emoji shown left of heading (optional)" />
                  <InlineField label="Description" value={col.desc || ""} onChange={v => updateColumn(ci, "desc", v)} placeholder="Text under the heading (optional)" />
                </div>
              </div>
              <div className="flex flex-col gap-0.5 mt-4 flex-shrink-0">
                <button onClick={e => { e.stopPropagation(); moveColumn(ci, -1); }} disabled={ci === 0} aria-label={`Move column ${ci + 1} up`} title="Move up (Alt+↑)" className="bg-transparent border-none cursor-pointer text-gray-400 hover:text-indigo-500 disabled:opacity-30 transition-colors flex items-center"><ArrowUp size={12} /></button>
                <button onClick={e => { e.stopPropagation(); moveColumn(ci, 1); }} disabled={ci === columns.length - 1} aria-label={`Move column ${ci + 1} down`} title="Move down (Alt+↓)" className="bg-transparent border-none cursor-pointer text-gray-400 hover:text-indigo-500 disabled:opacity-30 transition-colors flex items-center"><ArrowDown size={12} /></button>
                <button onClick={e => { e.stopPropagation(); removeColumn(ci); }} aria-label={`Remove column ${ci + 1}`} className="bg-transparent border-none cursor-pointer text-red-300 hover:text-red-400 transition-colors mt-1 flex items-center"><X size={13} /></button>
              </div>
            </div>

            {/* Column body: feature card or link list */}
            {!collapsedCols[ci] && FEATURE_TYPES.includes(col.type ?? "links") && col.feature && (
              <div className="bg-white border border-indigo-50 rounded-lg p-2.5 mb-1.5 shadow-sm">
                <InlineField label="Badge" value={col.feature.badge || ""} onChange={v => setColFeature(ci, "badge", v)} placeholder="e.g. New!" />
                <InlineField label="Image URL" value={col.feature.image || ""} onChange={v => setColFeature(ci, "image", v)} placeholder="https://… (optional)" />
                <InlineField label="Title" value={col.feature.title} onChange={v => setColFeature(ci, "title", v)} placeholder="Card title" />
                <InlineField label="Description" value={col.feature.desc || ""} onChange={v => setColFeature(ci, "desc", v)} placeholder="Short description (optional)" />
                <InlineField label="Button label" value={col.feature.ctaLabel || ""} onChange={v => setColFeature(ci, "ctaLabel", v)} placeholder="e.g. Learn more" />
                <InlineField label="Button URL" value={col.feature.ctaHref || ""} onChange={v => setColFeature(ci, "ctaHref", v)} placeholder="/path" />
                <InlineField label="Background" value={col.feature.bg || ""} onChange={v => setColFeature(ci, "bg", v)} placeholder="CSS color or gradient" />
              </div>
            )}

            {/* Links */}
            {!collapsedCols[ci] && !FEATURE_TYPES.includes(col.type ?? "links") && col.links.map((link, li) => {
              const linkSub: SubSelection = { kind: "link", columnIndex: ci, linkIndex: li };
              const linkSelected = isSub(linkSub);
              return (
                <div
                  key={li}
                  data-sub-key={`link:${ci}:${li}`}
                  onClick={e => { e.stopPropagation(); onSelectSub?.(linkSub); }}
                  className="bg-white border rounded-lg p-2.5 mb-1.5 shadow-sm transition-colors cursor-pointer"
                  style={linkSelected ? { borderColor: "#6366f1", boxShadow: "0 0 0 1px #6366f1", background: "#eef2ff" } : { borderColor: "#eef2ff" }}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">Link {li + 1}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={e => { e.stopPropagation(); moveLink(ci, li, -1); }} disabled={li === 0} aria-label={`Move link up`} className="bg-transparent border-none cursor-pointer text-gray-300 hover:text-indigo-500 disabled:opacity-30 flex items-center"><ArrowUp size={10} /></button>
                      <button onClick={e => { e.stopPropagation(); moveLink(ci, li, 1); }} disabled={li === col.links.length - 1} aria-label={`Move link down`} className="bg-transparent border-none cursor-pointer text-gray-300 hover:text-indigo-500 disabled:opacity-30 flex items-center"><ArrowDown size={10} /></button>
                      <button onClick={e => { e.stopPropagation(); removeLink(ci, li); }} aria-label={`Remove link`} className="bg-transparent border-none cursor-pointer text-red-300 hover:text-red-400 transition-colors flex items-center"><X size={12} /></button>
                    </div>
                  </div>
                  <InlineField label="Label" value={link.label} onChange={v => updateLink(ci, li, "label", v)} placeholder="Link label" />
                  <InlineField label="URL" value={link.href} onChange={v => updateLink(ci, li, "href", v)} placeholder="/path" />
                  <InlineField label="Description" value={link.desc || ""} onChange={v => updateLink(ci, li, "desc", v)} placeholder="Short description (optional)" />
                  <InlineField label="Icon" value={link.icon || ""} onChange={v => updateLink(ci, li, "icon", v)} placeholder="Emoji or icon (optional)" />
                </div>
              );
            })}

            {!collapsedCols[ci] && !FEATURE_TYPES.includes(col.type ?? "links") && (
              <button
                onClick={e => { e.stopPropagation(); addLink(ci); }}
                className="w-full py-1.5 border border-dashed border-indigo-200 rounded-lg bg-transparent text-indigo-400 text-[12px] font-semibold cursor-pointer mt-1 hover:bg-white hover:border-indigo-300 transition-all"
              >
                + Add Link
              </button>
            )}
            {!collapsedCols[ci] && (
              <button
                onClick={e => { e.stopPropagation(); removeColumn(ci); }}
                className="w-full py-1.5 border border-dashed border-red-200 rounded-lg bg-transparent text-red-400 text-[12px] font-semibold cursor-pointer mt-2 mb-1 hover:bg-red-50 hover:border-red-300 transition-all flex items-center justify-center gap-1"
              >
                <X size={11} /> Remove column
              </button>
            )}
          </div>
        );
      })}

      {showColPicker ? (
        <div className="border border-indigo-100 rounded-xl p-2 mb-2">
          <div className="grid grid-cols-2 gap-2">
            {COLUMN_TYPES.map(t => (
              <button
                key={t.type}
                onClick={() => addColumn(t.type)}
                className="text-left border border-gray-200 rounded-lg p-2.5 bg-white cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/50 transition-all"
              >
                <div className="mb-1 text-indigo-400"><t.icon size={18} /></div>
                <div className="text-xs font-bold text-gray-900">{t.name}</div>
                <div className="text-[10px] text-gray-400 leading-snug">{t.desc}</div>
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowColPicker(false)}
            className="w-full mt-2 py-1.5 bg-transparent border-none text-gray-400 text-xs font-semibold cursor-pointer hover:text-gray-600"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowColPicker(true)}
          className="w-full py-2 border border-dashed border-indigo-300 rounded-xl bg-transparent text-indigo-500 text-sm font-semibold cursor-pointer hover:bg-indigo-50/50 hover:border-indigo-400 transition-all"
        >
          + Add Column
        </button>
      )}

      {/* Grid layout — columns, gap and column width for the mega menu */}
      {appearance && onAppearanceField && (
        <div className="mt-4 border-t border-indigo-100 pt-3">
          <button
            onClick={() => setLayoutOpen(o => !o)}
            aria-expanded={layoutOpen}
            className="w-full flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 bg-transparent border-none cursor-pointer text-left hover:text-gray-600 transition-colors"
          >
            {layoutOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />} Grid layout
          </button>
          {layoutOpen && (
            <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3">
              {LAYOUT_FIELDS.map(f => {
                const value = appearance[f.key];
                const modified = value !== defaultAppearance[f.key];
                return (
                  <div key={f.key} className="mb-2.5 last:mb-0">
                    <div className="flex justify-between items-center mb-1">
                      <label htmlFor={`layout-${f.key}`} className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{f.label}</label>
                      {modified && (
                        <Tooltip label="Reset to default">
                          <button
                            onClick={() => onAppearanceField(f.key, defaultAppearance[f.key])}
                            aria-label={`Reset ${f.label} to default`}
                            className="bg-transparent border-none cursor-pointer text-gray-400 hover:text-indigo-500 transition-colors flex items-center p-0"
                          >
                            <RotateCcw size={11} />
                          </button>
                        </Tooltip>
                      )}
                    </div>
                    <input
                      id={`layout-${f.key}`}
                      type="number"
                      min={f.min}
                      value={value}
                      onChange={e => {
                        const n = parseFloat(e.target.value);
                        if (Number.isFinite(n) && n >= f.min) {
                          onAppearanceField(f.key, n as AppearanceSettings[typeof f.key]);
                        }
                      }}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-sm text-gray-900 outline-none bg-white focus:border-indigo-300 transition-colors"
                    />
                  </div>
                );
              })}
              <div className="text-[10px] text-gray-400 leading-snug mt-2">
                Applies to every mega menu. Also available in Settings → Mega menu grid.
              </div>
            </div>
          )}
        </div>
      )}

      {/* Icon grid */}
      <div className="mt-4 border-t border-indigo-100 pt-3">
        <button
          onClick={() => setGridOpen(o => !o)}
          className="w-full flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 bg-transparent border-none cursor-pointer text-left hover:text-gray-600 transition-colors"
        >
          {gridOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />} Icon grid
        </button>
        {gridOpen && (item.grid ? (
          <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 pb-1">
            <InlineField label="Grid heading" value={item.grid.heading || ""} onChange={v => setGrid({ heading: v, items: item.grid?.items || [] })} placeholder="e.g. Products (optional)" />
            {(item.grid.items || []).map((g, gi) => {
              const gridSub: SubSelection = { kind: "grid-item", gridIndex: gi };
              const gridSelected = isSub(gridSub);
              return (
                <div
                  key={gi}
                  data-sub-key={`grid:${gi}`}
                  onClick={() => onSelectSub?.(gridSub)}
                  className="bg-white border rounded-lg p-2.5 mb-1.5 shadow-sm cursor-pointer transition-colors"
                  style={gridSelected ? { borderColor: "#6366f1", boxShadow: "0 0 0 1px #6366f1", background: "#eef2ff" } : { borderColor: "#eef2ff" }}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">Item {gi + 1}</span>
                    <button
                      onClick={e => { e.stopPropagation(); removeGridItem(gi); }}
                      aria-label={`Remove grid item ${gi + 1}`}
                      className="bg-transparent border-none cursor-pointer text-red-300 hover:text-red-400 transition-colors flex items-center"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <InlineField label="Icon" value={g.icon || ""} onChange={v => updateGridItem(gi, "icon", v)} placeholder="Emoji (optional)" />
                  <InlineField label="Title" value={g.title} onChange={v => updateGridItem(gi, "title", v)} placeholder="Item title" />
                  <InlineField label="Description" value={g.desc || ""} onChange={v => updateGridItem(gi, "desc", v)} placeholder="Short description (optional)" />
                  <InlineField label="URL" value={g.href || ""} onChange={v => updateGridItem(gi, "href", v)} placeholder="/path (optional)" />
                </div>
              );
            })}
            <button
              onClick={addGridItem}
              className="w-full py-1.5 border border-dashed border-indigo-200 rounded-lg bg-transparent text-indigo-400 text-[12px] font-semibold cursor-pointer mt-1 hover:bg-white hover:border-indigo-300 transition-all"
            >
              + Add item
            </button>
            <button
              onClick={removeGrid}
              className="bg-transparent border-none cursor-pointer text-red-300 text-xs font-semibold hover:text-red-400 transition-colors pb-2 pt-2 flex items-center gap-1"
            >
              <X size={11} /> Remove icon grid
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
          {featuredOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />} Featured card (right side)
        </button>
        {featuredOpen && (item.featured ? (
          <div
            data-sub-key="featured"
            onClick={() => onSelectSub?.({ kind: "featured" })}
            className="bg-indigo-50/50 border rounded-xl p-3 pb-1 cursor-pointer transition-colors"
            style={isSub({ kind: "featured" }) ? { borderColor: "#6366f1", boxShadow: "0 0 0 1px #6366f1" } : { borderColor: "#e0e7ff" }}
          >
            <InlineField label="Badge" value={item.featured.badge || ""} onChange={v => setFeatured("badge", v)} placeholder="e.g. New!" />
            <InlineField label="Image URL" value={item.featured.image || ""} onChange={v => setFeatured("image", v)} placeholder="https://… (optional)" />
            <InlineField label="Title" value={item.featured.title} onChange={v => setFeatured("title", v)} placeholder="Card title" />
            <InlineField label="Description" value={item.featured.desc || ""} onChange={v => setFeatured("desc", v)} placeholder="Card description (optional)" />
            <InlineField label="Button label" value={item.featured.ctaLabel || ""} onChange={v => setFeatured("ctaLabel", v)} placeholder="e.g. Learn more" />
            <InlineField label="Button URL" value={item.featured.ctaHref || ""} onChange={v => setFeatured("ctaHref", v)} placeholder="/path" />
            <InlineField label="Background" value={item.featured.bg || ""} onChange={v => setFeatured("bg", v)} placeholder="CSS color or gradient" />
            <button
              onClick={e => { e.stopPropagation(); removeFeatured(); }}
              className="bg-transparent border-none cursor-pointer text-red-300 text-xs font-semibold hover:text-red-400 transition-colors pb-2 flex items-center gap-1"
            >
              <X size={11} /> Remove featured card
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
