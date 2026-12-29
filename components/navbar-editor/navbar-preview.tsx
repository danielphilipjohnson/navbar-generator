import type * as React from "react";
import { useRef, useState } from "react";
import type { NavbarPreviewProps, DropdownNavItem, MegaNavItem, NavItem } from "./types";
import { resolveTokenValue } from "@/lib/design-tokens";

export function NavbarPreview({ items, activeMenu, setActiveMenu, appearance, selectedId, onSelectItem, onAddItemAt, interactionMode, device = "desktop", tokens, mappings }: NavbarPreviewProps) {
  const navBg = (tokens && mappings && resolveTokenValue(mappings.navbarBackground, tokens)) || appearance.bgColor;
  const ctaBg = (tokens && mappings && resolveTokenValue(mappings.ctaBackground, tokens)) || appearance.brandColor;
  const linkColor = (tokens && mappings && resolveTokenValue(mappings.linkColor, tokens)) || appearance.textColor;
  const visibleItems = items.filter(it => {
    if (device === "mobile") return it.visibleOnMobile !== false;
    if (device === "tablet") return it.visibleOnTablet !== false;
    return true;
  });
  const {
    logo, brandColor, fontFamily, fontSize, fontWeight, lineHeight,
    textColor, hoverBg, activeBg, borderColor,
    height, menuWidth, unit, borderRadius, borderWidth,
    menuShadow, shadowIntensity, shadowBlur, animationEffect, animationDuration,
  } = appearance;
  const sized = `${fontSize}${unit}`;
  const navHeight = `${height}${unit}`;
  const logoDot = logo.endsWith(".") ? "." : "";
  const logoBase = logoDot ? logo.slice(0, -1) : logo;
  const rootRef = useRef<HTMLDivElement>(null);
  const [dropdownLeft, setDropdownLeft] = useState<number | null>(null);

  const shadowMap: Record<string, string> = {
    None: "none",
    Light: `0 2px ${shadowBlur * 0.4}px rgba(0,0,0,0.06)`,
    Medium: `0 8px ${shadowBlur}px rgba(0,0,0,0.12)`,
    Strong: `0 16px ${shadowBlur * 1.5}px rgba(0,0,0,0.18)`,
  };
  const menuShadowStyle = menuShadow ? shadowMap[shadowIntensity] ?? shadowMap.Medium : "none";
  const animStyle = animationEffect === "None" ? "none" : `${animationEffect.toLowerCase()} ${animationDuration}ms ease`;

  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    if (activeMenu === id) {
      setActiveMenu(null);
      return;
    }
    const root = rootRef.current?.getBoundingClientRect();
    const btn = e.currentTarget.getBoundingClientRect();
    setDropdownLeft(root ? btn.left - root.left : 0);
    setActiveMenu(id);
  };

  return (
    <div ref={rootRef} className="relative font-sans">
      <nav
        className="flex items-center justify-between relative z-10"
        style={{
          background: navBg,
          height: navHeight,
          padding: `${appearance.paddingY}px ${appearance.padding}px`,
          margin: appearance.margin ? `${appearance.margin}px` : 0,
          borderBottom: `${borderWidth}px solid ${borderColor}`,
          fontFamily,
        }}
      >
        {(() => {
          const ctaItems = visibleItems.filter(i => i.isCta && i.type === "link");
          const linkItems = visibleItems.filter(i => !(i.isCta && i.type === "link"));
          const logoEl = (
            <div className="font-extrabold text-xl tracking-tighter shrink-0" style={{ color: textColor }}>
              {logoBase}
              {logoDot && <span style={{ color: brandColor }}>{logoDot}</span>}
            </div>
          );
          const renderItem = (item: NavItem) => (
            <div key={item.id} className="contents">
            {interactionMode === "edit" && onAddItemAt && items.findIndex(x => x.id === item.id) < items.length - 1 && (
              <button
                onClick={(e) => { e.stopPropagation(); onAddItemAt(items.findIndex(x => x.id === item.id) + 1); }}
                title="Insert nav item here"
                className="w-5 h-5 rounded-full border border-dashed border-indigo-300 bg-white text-indigo-400 text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-indigo-50 hover:border-indigo-400 hover:text-indigo-500 shrink-0 self-center transition-colors"
              >
                +
              </button>
            )}
            <div
              className="relative"
              style={interactionMode === "edit" && selectedId && selectedId !== item.id ? { opacity: 0.35, transition: "opacity 0.15s" } : { transition: "opacity 0.15s" }}
            >
              {selectedId === item.id && (
                <span className="absolute -top-[22px] left-0 bg-indigo-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded z-20 whitespace-nowrap pointer-events-none">
                  {item.label}
                </span>
              )}
              {item.isCta && item.type === "link" ? (
                <button
                  onClick={() => { if (interactionMode === "edit") onSelectItem?.(item.id); }}
                  className="text-white border-none rounded-lg px-[18px] py-2 font-semibold cursor-pointer ml-2 transition-opacity hover:opacity-90"
                  style={{ backgroundColor: ctaBg, fontSize: sized, ...(selectedId === item.id ? { boxShadow: "0 0 0 2px #6366f1" } : {}) }}
                >
                  {item.label}
                </button>
              ) : (
                <button
                  onClick={(e) => {
                    if (interactionMode === "preview") toggleMenu(e, item.id);
                    else onSelectItem?.(item.id);
                  }}
                  className="border-none cursor-pointer flex items-center gap-1 transition-colors"
                  style={{
                    fontSize: sized,
                    fontWeight,
                    lineHeight,
                    borderRadius: `${borderRadius}px`,
                    padding: "8px 14px",
                    background: activeMenu === item.id ? activeBg : "transparent",
                    color: linkColor,
                    ...(selectedId === item.id ? { boxShadow: `0 0 0 2px ${brandColor}` } : {}),
                  }}
                  onMouseEnter={e => { if (activeMenu !== item.id) e.currentTarget.style.background = hoverBg; }}
                  onMouseLeave={e => { if (activeMenu !== item.id) e.currentTarget.style.background = "transparent"; }}
                >
                  {item.label}
                  {(item.type === "dropdown" || item.type === "mega") && (
                    <span className="text-[10px] opacity-50 mt-0.5">▾</span>
                  )}
                </button>
              )}

            </div>
            </div>
          );
          const linksRow = (list: NavItem[], style: React.CSSProperties = {}) => (
            <div className="flex items-center gap-4 overflow-x-auto" style={style}>{list.map(renderItem)}</div>
          );
          const ctas = <>{ctaItems.map(renderItem)}</>;
          switch (appearance.layout) {
            case "logo-left-links-centre":
              return <>{logoEl}<div style={{ flex: 1, display: "flex", justifyContent: "center" }}>{linksRow(linkItems)}</div>{ctas}</>;
            case "logo-left-links-left":
              return <>{logoEl}{linksRow(linkItems)}<div style={{ flex: 1 }} />{ctas}</>;
            case "logo-centre-split": {
              const half = Math.ceil(linkItems.length / 2);
              return <>
                <div style={{ flex: 1, display: "flex", justifyContent: "flex-end" }}>{linksRow(linkItems.slice(0, half))}</div>
                {logoEl}
                <div style={{ flex: 1, display: "flex", justifyContent: "flex-start" }}>{linksRow(linkItems.slice(half))}</div>
                {ctas}
              </>;
            }
            default:
              return <>{logoEl}<div style={{ display: "flex", alignItems: "center", gap: 16 }}>{linksRow(linkItems)}{ctas}</div></>;
          }
        })()}
      </nav>

      {/* Dropdown — absolute under the nav, outside the links row so overflow-x-auto can't clip it */}
      {(() => {
        const dd = visibleItems.find(i => i.id === activeMenu && i.type === "dropdown") as DropdownNavItem | undefined;
        if (!dd || dropdownLeft === null) return null;
        return (
          <div
            className="absolute overflow-hidden z-[100]"
            style={{
              top: "calc(100% + 8px)",
              left: dropdownLeft,
              minWidth: menuWidth,
              background: navBg,
              border: `${borderWidth}px solid ${borderColor}`,
              borderRadius,
              boxShadow: menuShadowStyle,
              animation: animStyle,
            }}
          >
            {dd.children?.map((child) => (
              <div
                key={child.id}
                className="px-4 py-2.5 text-sm cursor-pointer font-medium transition-colors"
                style={{ color: linkColor, borderBottom: `${borderWidth}px solid ${borderColor}` }}
                onMouseEnter={e => { e.currentTarget.style.background = hoverBg; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
              >
                {child.label}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Mega Menu — absolute under the nav, outside the links row so overflow-x-auto can't clip it */}
      {(() => {
        const mega = visibleItems.find(i => i.id === activeMenu && i.type === "mega") as MegaNavItem | undefined;
        if (!mega) return null;
        return (
          <div
            className="absolute left-0 right-0 top-full z-[100] px-4 sm:px-[60px] py-7 flex flex-wrap gap-6 sm:gap-[60px] max-h-[70vh] overflow-y-auto"
            style={{
              background: navBg,
              borderBottom: `${borderWidth}px solid ${borderColor}`,
              boxShadow: menuShadowStyle,
              animation: animStyle,
              fontFamily,
            }}
          >
            {mega.columns?.map((col, ci) => (
              <div key={ci}>
                {((col.type === "feature" || col.type === "editorial" || col.type === "product") && col.feature) ? (
                  <div
                    className="w-[240px] rounded-2xl p-4 flex flex-col text-white overflow-hidden"
                    style={{ background: col.feature.bg || "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
                  >
                    {col.feature.badge && (
                      <span className="self-start bg-white/90 text-gray-900 text-[10px] font-bold rounded-full px-2 py-0.5 mb-2">
                        {col.feature.badge}
                      </span>
                    )}
                    {col.feature.image && (
                      <div
                        className="w-full h-20 rounded-lg mb-2 bg-white/20 bg-cover bg-center"
                        style={{ backgroundImage: `url(${col.feature.image})` }}
                      />
                    )}
                    <div className="text-sm font-bold leading-snug mb-0.5">{col.feature.title}</div>
                    {col.feature.desc && (
                      <div className="text-[11px] text-white/80 mb-2 leading-snug">{col.feature.desc}</div>
                    )}
                    {col.feature.ctaLabel && (
                      <span className="mt-auto inline-flex items-center gap-1 bg-white text-gray-900 text-xs font-semibold rounded-lg px-3 py-1.5 self-start cursor-pointer">
                        {col.feature.ctaLabel} →
                      </span>
                    )}
                  </div>
                ) : (
                <>
                <div className="text-[11px] font-bold uppercase tracking-widest mb-1 flex items-center gap-1.5" style={{ color: linkColor, opacity: 0.5 }}>
                  {col.icon && <span>{col.icon}</span>}
                  {col.heading}
                </div>
                {col.desc && (
                  <div className="text-xs mb-3 leading-snug" style={{ color: linkColor, opacity: 0.6 }}>{col.desc}</div>
                )}
                {col.links.map((link, li) => (
                  <div key={li} className="mb-2.5 cursor-pointer group">
                    <div className="text-sm font-semibold transition-colors flex items-center gap-1.5" style={{ color: linkColor }}>
                      {link.icon && <span>{link.icon}</span>}
                      {link.label}
                    </div>
                    {link.desc && (
                      <div className="text-xs mt-0.5 transition-colors" style={{ color: linkColor, opacity: 0.6 }}>
                        {link.desc}
                      </div>
                    )}
                  </div>
                ))}
                </>
                )}
              </div>
            ))}
            {mega.grid && mega.grid.items.length > 0 && (
              <div className="w-full">
                {mega.grid.heading && (
                  <div className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                    {mega.grid.heading}
                  </div>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
                  {mega.grid.items.map((g, gi) => (
                    <div key={gi} className="cursor-pointer group">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-7 h-7 rounded-md bg-indigo-50 flex items-center justify-center text-sm shrink-0">
                          {g.icon || "🔹"}
                        </span>
                        <span className="text-sm font-semibold text-gray-900 group-hover:text-indigo-500 transition-colors">
                          {g.title}
                        </span>
                      </div>
                      {g.desc && (
                        <div className="text-xs text-gray-500 leading-snug pl-9">{g.desc}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {mega.featured && (
              <div
                className="w-[280px] shrink-0 rounded-2xl p-5 flex flex-col text-white overflow-hidden"
                style={{ background: mega.featured.bg || "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
              >
                {mega.featured.badge && (
                  <span className="self-start bg-white/90 text-gray-900 text-[11px] font-bold rounded-full px-2.5 py-1 mb-3">
                    {mega.featured.badge}
                  </span>
                )}
                {mega.featured.image && (
                  <div
                    className="w-16 h-16 rounded-full mb-3 bg-white/20 bg-cover bg-center"
                    style={{ backgroundImage: `url(${mega.featured.image})` }}
                  />
                )}
                <div className="text-lg font-bold leading-snug mb-1">{mega.featured.title}</div>
                {mega.featured.desc && (
                  <div className="text-sm text-white/80 mb-4 leading-snug">{mega.featured.desc}</div>
                )}
                {mega.featured.ctaLabel && (
                  <span className="mt-auto inline-flex items-center justify-center gap-1 bg-white text-gray-900 text-sm font-semibold rounded-lg px-4 py-2 self-start cursor-pointer">
                    {mega.featured.ctaLabel} →
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
