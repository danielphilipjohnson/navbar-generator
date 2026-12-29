import type * as React from "react";
import { useRef, useState, useEffect, useCallback } from "react";
import type { NavbarPreviewProps, DropdownNavItem, MegaNavItem, NavItem, SubSelection } from "./types";
import { subSelectionEquals } from "./store";
import { resolveTokenValue } from "@/lib/design-tokens";

export function NavbarPreview({ items, activeMenu, setActiveMenu, appearance, selectedId, selectedSub, onSelectItem, onAddItemAt, interactionMode, device = "desktop", tokens, mappings, onContextMenuItem, searchQuery }: NavbarPreviewProps) {
  const navBg = (tokens && mappings && resolveTokenValue(mappings.navbarBackground, tokens)) || appearance.bgColor;
  const ctaBg = (tokens && mappings && resolveTokenValue(mappings.ctaBackground, tokens)) || appearance.brandColor;
  const linkColor = (tokens && mappings && resolveTokenValue(mappings.linkColor, tokens)) || appearance.textColor;

  const overrides = device !== "desktop" ? (appearance.responsiveOverrides[device] ?? {}) : {};
  const effHeight = overrides.height ?? appearance.height;
  const effPadding = overrides.padding ?? appearance.padding;
  const effPaddingY = overrides.paddingY ?? appearance.paddingY;
  const effFontSize = overrides.fontSize ?? appearance.fontSize;
  const effLayout = overrides.layout ?? appearance.layout;

  const visibleItems = items.filter(it => {
    if (device === "mobile") return it.visibleOnMobile !== false && overrides.visible !== false;
    if (device === "tablet") return it.visibleOnTablet !== false;
    return true;
  });
  const {
    logo, brandColor, fontFamily, fontWeight, lineHeight,
    textColor, hoverBg, activeBg, borderColor,
    unit, borderRadius, borderWidth,
    menuShadow, shadowIntensity, shadowBlur, animationEffect, animationDuration,
    openOn, openDelay, closeBehaviour, mobileMenuPattern, stickyMode,
    overflowMode, megaGridColumns, megaGridGap, megaColumnWidth, a11y,
  } = appearance;
  const sized = `${effFontSize}${unit}`;
  const navHeight = `${effHeight}${unit}`;
  const logoDot = logo.endsWith(".") ? "." : "";
  const logoBase = logoDot ? logo.slice(0, -1) : logo;
  const rootRef = useRef<HTMLDivElement>(null);
  const [dropdownLeft, setDropdownLeft] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedAccordion, setExpandedAccordion] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollY = useRef(0);

  const reducedMotion = a11y.reducedMotion || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

  const shadowMap: Record<string, string> = {
    None: "none",
    Light: `0 2px ${shadowBlur * 0.4}px rgba(0,0,0,0.06)`,
    Medium: `0 8px ${shadowBlur}px rgba(0,0,0,0.12)`,
    Strong: `0 16px ${shadowBlur * 1.5}px rgba(0,0,0,0.18)`,
  };
  const menuShadowStyle = menuShadow ? shadowMap[shadowIntensity] ?? shadowMap.Medium : "none";
  const animStyle = reducedMotion || animationEffect === "None" ? "none" : `${animationEffect.toLowerCase()} ${animationDuration}ms ease`;
  const focusRingStyle = a11y.focusRing ? `0 0 0 2px ${a11y.focusRingColor}` : "none";

  // Sticky / scroll behaviour
  useEffect(() => {
    if (stickyMode === "none") return;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 10);
      if (stickyMode === "hide-on-scroll") {
        setNavVisible(y < lastScrollY.current || y < 50);
      }
      lastScrollY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [stickyMode]);

  // Keyboard: Escape closes menus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setActiveMenu(null); setMobileOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setActiveMenu]);

  // Close on outside click
  useEffect(() => {
    if (closeBehaviour !== "On outside click" || !activeMenu) return;
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setActiveMenu(null);
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, [closeBehaviour, activeMenu, setActiveMenu]);

  const toggleMenu = useCallback((e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    if (activeMenu === id) { setActiveMenu(null); return; }
    const root = rootRef.current?.getBoundingClientRect();
    const btn = e.currentTarget.getBoundingClientRect();
    setDropdownLeft(root ? btn.left - root.left : 0);
    setActiveMenu(id);
  }, [activeMenu, setActiveMenu]);

  const handleMenuEnter = (id: string) => {
    if (openOn !== "Hover") return;
    if (openDelay > 0) {
      setTimeout(() => setActiveMenu(id), openDelay);
    } else {
      setActiveMenu(id);
    }
  };

  const isMobileDevice = device === "mobile";
  const editMode = interactionMode === "edit";
  const isSub = (id: string, s: SubSelection) => editMode && selectedId === id && subSelectionEquals(selectedSub, s);
  const subRing = (active: boolean): React.CSSProperties => active ? { outline: "2px solid #6366f1", outlineOffset: 1, borderRadius: 6 } : {};
  const query = searchQuery?.trim().toLowerCase() ?? "";
  const matchesSearch = (text: string | undefined) => !!query && !!text && text.toLowerCase().includes(query);
  const searchRing = (matched: boolean): React.CSSProperties => matched ? { outline: "2px dashed #f59e0b", outlineOffset: 2, borderRadius: 6 } : {};
  const ctx = (id: string, sub: SubSelection | null) => (e: React.MouseEvent) => {
    if (!editMode || !onContextMenuItem) return;
    e.preventDefault();
    e.stopPropagation();
    onContextMenuItem(e, id, sub);
  };
  const navStyle: React.CSSProperties = {
    background: stickyMode === "transparent-solid" && !scrolled ? "transparent" : navBg,
    height: navHeight,
    padding: `${effPaddingY}px ${effPadding}px`,
    margin: appearance.margin ? `${appearance.margin}px` : 0,
    borderBottom: `${borderWidth}px solid ${borderColor}`,
    fontFamily,
    transition: reducedMotion ? "none" : "background 0.3s, transform 0.3s, box-shadow 0.3s",
    ...(stickyMode === "sticky" ? { position: "sticky", top: 0, zIndex: 50 } : {}),
    ...(stickyMode === "fixed" ? { position: "fixed", top: 0, left: 0, right: 0, zIndex: 50 } : {}),
    ...(stickyMode === "hide-on-scroll" ? { position: "fixed", top: 0, left: 0, right: 0, zIndex: 50, transform: navVisible ? "translateY(0)" : "translateY(-100%)" } : {}),
    ...(stickyMode === "transparent-solid" && scrolled ? { boxShadow: menuShadowStyle } : {}),
    ...(effLayout === "floating" ? { borderRadius, boxShadow: menuShadowStyle, margin: `${appearance.margin || 8}px ${effPadding}px`, border: `${borderWidth}px solid ${borderColor}` } : {}),
  };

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
        onContextMenu={ctx(item.id, null)}
        style={interactionMode === "edit" && selectedId && selectedId !== item.id ? { opacity: 0.35, transition: "opacity 0.15s" } : { transition: "opacity 0.15s" }}
      >
        {selectedId === item.id && (
          <span className="absolute -top-[22px] left-0 bg-indigo-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded z-20 whitespace-nowrap pointer-events-none">
            {item.label}
          </span>
        )}
        {item.isCta && item.type === "link" ? (
          <button
            onClick={() => { if (editMode) onSelectItem?.(item.id); }}
            aria-label={a11y.ariaLabels ? `${item.label} (call to action)` : undefined}
            style={{ backgroundColor: ctaBg, fontSize: sized, color: "#fff", border: "none", borderRadius: `${borderRadius}px`, padding: "8px 18px", fontWeight: 600, cursor: "pointer", marginLeft: 8, ...(selectedId === item.id ? { boxShadow: focusRingStyle } : {}), ...searchRing(matchesSearch(item.label)) }}
          >
            {item.label}
          </button>
        ) : (
          <button
            onClick={(e) => {
              if (!editMode) { toggleMenu(e, item.id); return; }
              onSelectItem?.(item.id);
              if (item.type === "dropdown" || item.type === "mega") {
                if (activeMenu === item.id) { setActiveMenu(null); return; }
                const root = rootRef.current?.getBoundingClientRect();
                const btn = e.currentTarget.getBoundingClientRect();
                setDropdownLeft(root ? btn.left - root.left : 0);
                setActiveMenu(item.id);
              }
            }}
            onMouseEnter={() => handleMenuEnter(item.id)}
            aria-expanded={activeMenu === item.id}
            aria-haspopup={item.type === "dropdown" || item.type === "mega" ? "true" : undefined}
            aria-label={a11y.ariaLabels ? item.label : undefined}
            className="border-none cursor-pointer flex items-center gap-1 transition-colors"
            style={{
              fontSize: sized, fontWeight, lineHeight, borderRadius: `${borderRadius}px`,
              padding: "8px 14px",
              background: activeMenu === item.id ? activeBg : "transparent",
              color: linkColor,
              outline: "none",
              ...(selectedId === item.id ? { boxShadow: focusRingStyle } : {}),
              ...searchRing(matchesSearch(item.label)),
            }}
            onFocus={e => { if (a11y.focusRing) e.currentTarget.style.boxShadow = focusRingStyle; }}
            onBlur={e => { e.currentTarget.style.boxShadow = selectedId === item.id ? focusRingStyle : "none"; }}
            onMouseLeave={e => { if (activeMenu !== item.id) e.currentTarget.style.background = "transparent"; }}
          >
            {item.label}
            {(item.type === "dropdown" || item.type === "mega") && <span className="text-[10px] opacity-50 mt-0.5" aria-hidden="true">▾</span>}
          </button>
        )}
      </div>
    </div>
  );

  const linksRow = (list: NavItem[]) => (
    <div className={overflowMode === "scroll" ? "flex items-center gap-4 overflow-x-auto" : overflowMode === "wrap" ? "flex items-center gap-4 flex-wrap" : "flex items-center gap-4 overflow-hidden"}>{list.map(renderItem)}</div>
  );

  const ctaItems = visibleItems.filter(i => i.isCta && i.type === "link");
  const linkItems = visibleItems.filter(i => !(i.isCta && i.type === "link"));
  const ctas = <>{ctaItems.map(renderItem)}</>;

  const renderDesktopLayout = () => {
    switch (effLayout) {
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
      case "stacked":
        return <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, width: "100%" }}>
          {logoEl}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>{linksRow(linkItems)}{ctas}</div>
        </div>;
      case "floating":
      default:
        return <>{logoEl}<div style={{ display: "flex", alignItems: "center", gap: 16 }}>{linksRow(linkItems)}{ctas}</div></>;
    }
  };

  // Mobile menu content per pattern
  const renderMobileMenu = () => {
    if (!mobileOpen) return null;
    const surface = navBg;
    const baseStyle: React.CSSProperties = { background: surface, color: linkColor, fontFamily };
    switch (mobileMenuPattern) {
      case "fullscreen":
        return (
          <div style={{ position: "fixed", inset: 0, zIndex: 200, ...baseStyle, display: "flex", flexDirection: "column", padding: 24, animation: animStyle }} role="dialog" aria-modal="true" aria-label="Navigation menu">
            <button onClick={() => setMobileOpen(false)} aria-label="Close menu" style={{ alignSelf: "flex-end", background: "none", border: "none", fontSize: 24, cursor: "pointer", color: linkColor }}>✕</button>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 20 }}>
              {visibleItems.map(item => (
                <div key={item.id}>
                  <button onClick={() => { if (editMode) { onSelectItem?.(item.id); return; } setActiveMenu(activeMenu === item.id ? null : item.id); if (item.type === "link") setMobileOpen(false); }} style={{ width: "100%", textAlign: "left", background: "none", border: "none", padding: "12px 0", fontSize: 18, fontWeight: 600, color: linkColor, cursor: "pointer", borderBottom: `${borderWidth}px solid ${borderColor}` }}>
                    {item.label} {(item.type === "dropdown" || item.type === "mega") && "▾"}
                  </button>
                  {activeMenu === item.id && item.type === "dropdown" && (item as DropdownNavItem).children?.map(c => (
                    <div key={c.id} onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(item.id, { kind: "child", childId: c.id }); } }} style={{ paddingLeft: 16, padding: "8px 0 8px 16px", fontSize: 15, borderBottom: `${borderWidth}px solid ${borderColor}`, ...subRing(isSub(item.id, { kind: "child", childId: c.id })) }}>{c.label}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        );
      case "accordion":
        return (
          <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 100, ...baseStyle, borderBottom: `${borderWidth}px solid ${borderColor}`, boxShadow: menuShadowStyle, animation: animStyle }} role="menu">
            {visibleItems.map(item => (
              <div key={item.id}>
                <button
                  onClick={() => { if (editMode) { onSelectItem?.(item.id); return; } setExpandedAccordion(expandedAccordion === item.id ? null : item.id); }}
                  aria-expanded={expandedAccordion === item.id}
                  style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "none", border: "none", padding: "14px 20px", fontSize: 15, fontWeight: 600, color: linkColor, cursor: "pointer", borderBottom: `${borderWidth}px solid ${borderColor}` }}
                >
                  {item.label}
                  {(item.type === "dropdown" || item.type === "mega") && <span aria-hidden="true">{expandedAccordion === item.id ? "▴" : "▾"}</span>}
                </button>
                {expandedAccordion === item.id && (item.type === "dropdown" || item.type === "mega") && (
                  <div style={{ paddingLeft: 20, background: hoverBg }}>
                    {(item as DropdownNavItem).children?.map(c => <div key={c.id} onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(item.id, { kind: "child", childId: c.id }); } }} style={{ padding: "10px 0", fontSize: 14, borderBottom: `${borderWidth}px solid ${borderColor}`, ...subRing(isSub(item.id, { kind: "child", childId: c.id })) }}>{c.label}</div>)}
                    {(item as MegaNavItem).columns?.flatMap((c, ci) => c.links.map((l, li) => ({ l, ci, li }))).map(({ l, ci, li }) => <div key={`${ci}-${li}`} onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(item.id, { kind: "link", columnIndex: ci, linkIndex: li }); } }} style={{ padding: "10px 0", fontSize: 14, borderBottom: `${borderWidth}px solid ${borderColor}`, ...subRing(isSub(item.id, { kind: "link", columnIndex: ci, linkIndex: li })) }}>{l.label}</div>)}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      case "dropdown":
        return (
          <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 100, ...baseStyle, borderBottom: `${borderWidth}px solid ${borderColor}`, boxShadow: menuShadowStyle, animation: animStyle }} role="menu">
            {visibleItems.map(item => (
              <button key={item.id} onClick={() => { if (editMode) { onSelectItem?.(item.id); return; } setMobileOpen(false); if (item.type !== "link") setActiveMenu(item.id); }} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "14px 20px", fontSize: 15, fontWeight: 600, color: linkColor, cursor: "pointer", borderBottom: `${borderWidth}px solid ${borderColor}` }}>
                {item.label}
              </button>
            ))}
          </div>
        );
      case "drawer":
      default:
        return (
          <>
            <div onClick={() => setMobileOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 150 }} aria-hidden="true" />
            <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: "min(320px, 85vw)", zIndex: 200, ...baseStyle, boxShadow: menuShadowStyle, padding: 20, overflowY: "auto", animation: animStyle }} role="dialog" aria-modal="true" aria-label="Navigation menu">
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu" style={{ position: "absolute", top: 12, right: 12, background: "none", border: "none", fontSize: 18, cursor: "pointer", color: linkColor }}>✕</button>
              <div style={{ marginTop: 32, display: "flex", flexDirection: "column" }}>
                {visibleItems.map(item => (
                  <button key={item.id} onClick={() => { if (editMode) { onSelectItem?.(item.id); return; } if (item.type === "link") setMobileOpen(false); else setActiveMenu(activeMenu === item.id ? null : item.id); }} style={{ textAlign: "left", background: "none", border: "none", padding: "12px 0", fontSize: 16, fontWeight: 600, color: linkColor, cursor: "pointer", borderBottom: `${borderWidth}px solid ${borderColor}` }}>
                    {item.label} {(item.type === "dropdown" || item.type === "mega") && "▾"}
                  </button>
                ))}
              </div>
            </div>
          </>
        );
    }
  };

  return (
    <div ref={rootRef} className="relative font-sans">
      {a11y.skipLink && <a href="#main-content" className="sr-only focus:not-sr-only" style={{ position: "absolute", left: -9999 }}>Skip to content</a>}
      <nav aria-label="Main navigation" style={navStyle} className="flex items-center justify-between relative z-10">
        {isMobileDevice ? (
          <>
            {logoEl}
            <button
              onClick={() => setMobileOpen(o => !o)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: textColor, padding: 4 }}
            >
              {mobileOpen ? "✕" : "☰"}
            </button>
          </>
        ) : renderDesktopLayout()}
      </nav>

      {/* Mobile menu overlay */}
      {isMobileDevice && renderMobileMenu()}

      {/* Dropdown */}
      {!isMobileDevice && (() => {
        const dd = visibleItems.find(i => i.id === activeMenu && i.type === "dropdown") as DropdownNavItem | undefined;
        if (!dd || dropdownLeft === null) return null;
        return (
          <div role="menu" className="absolute overflow-hidden z-[100]" style={{ top: "calc(100% + 8px)", left: dropdownLeft, minWidth: appearance.menuWidth, background: navBg, border: `${borderWidth}px solid ${borderColor}`, borderRadius, boxShadow: menuShadowStyle, animation: animStyle }}>
            {dd.children?.map((child, idx) => (
              <div
                key={child.id}
                role="menuitem"
                tabIndex={0}
                className="px-4 py-2.5 text-sm cursor-pointer font-medium transition-colors"
                onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(dd.id, { kind: "child", childId: child.id }); } }}
                onContextMenu={ctx(dd.id, { kind: "child", childId: child.id })}
                style={{ color: linkColor, borderBottom: idx < dd.children.length - 1 ? `${borderWidth}px solid ${borderColor}` : "none", ...subRing(isSub(dd.id, { kind: "child", childId: child.id })), ...searchRing(matchesSearch(child.label)) }}
                onMouseEnter={e => { e.currentTarget.style.background = hoverBg; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
              >
                {child.label}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Mega Menu */}
      {!isMobileDevice && (() => {
        const mega = visibleItems.find(i => i.id === activeMenu && i.type === "mega") as MegaNavItem | undefined;
        if (!mega) return null;
        return (
          <div role="menu" className="absolute left-0 right-0 top-full z-[100] py-7 flex flex-wrap max-h-[70vh] overflow-y-auto px-4 sm:px-[60px]" style={{ gap: megaGridGap, background: navBg, borderBottom: `${borderWidth}px solid ${borderColor}`, boxShadow: menuShadowStyle, animation: animStyle, fontFamily }}>
            {mega.columns?.map((col, ci) => (
              <div key={ci} style={{ width: megaColumnWidth, flexShrink: 0, ...subRing(isSub(mega.id, { kind: "column", columnIndex: ci })) }} onContextMenu={ctx(mega.id, { kind: "column", columnIndex: ci })}>
                {((col.type === "feature" || col.type === "editorial" || col.type === "product") && col.feature) ? (
                  <div
                    className="rounded-2xl p-4 flex flex-col text-white overflow-hidden"
                    onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(mega.id, { kind: "column", columnIndex: ci }); } }}
                    style={{ background: col.feature.bg || "linear-gradient(135deg,#6366f1,#8b5cf6)", ...(editMode ? { cursor: "pointer" } : {}) }}
                  >
                    {col.feature.badge && <span className="self-start bg-white/90 text-gray-900 text-[10px] font-bold rounded-full px-2 py-0.5 mb-2">{col.feature.badge}</span>}
                    {col.feature.image && <div className="w-full h-20 rounded-lg mb-2 bg-white/20 bg-cover bg-center" style={{ backgroundImage: `url(${col.feature.image})` }} />}
                    <div className="text-sm font-bold leading-snug mb-0.5">{col.feature.title}</div>
                    {col.feature.desc && <div className="text-[11px] text-white/80 mb-2 leading-snug">{col.feature.desc}</div>}
                    {col.feature.ctaLabel && <span className="mt-auto inline-flex items-center gap-1 bg-white text-gray-900 text-xs font-semibold rounded-lg px-3 py-1.5 self-start cursor-pointer">{col.feature.ctaLabel} →</span>}
                  </div>
                ) : (
                  <>
                    <div
                      className="text-[11px] font-bold uppercase tracking-widest mb-1 flex items-center gap-1.5"
                      onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(mega.id, { kind: "column", columnIndex: ci }); } }}
                      style={{ color: linkColor, opacity: 0.5, ...(editMode ? { cursor: "pointer" } : {}), ...searchRing(matchesSearch(col.heading)) }}
                    >
                      {col.icon && <span aria-hidden="true">{col.icon}</span>}{col.heading}
                    </div>
                    {col.desc && <div className="text-xs mb-3 leading-snug" style={{ color: linkColor, opacity: 0.6 }}>{col.desc}</div>}
                    {col.links.map((link, li) => (
                      <div
                        key={li}
                        role="menuitem"
                        className="mb-2.5 cursor-pointer group"
                        onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(mega.id, { kind: "link", columnIndex: ci, linkIndex: li }); } }}
                        onContextMenu={ctx(mega.id, { kind: "link", columnIndex: ci, linkIndex: li })}
                        style={{ ...subRing(isSub(mega.id, { kind: "link", columnIndex: ci, linkIndex: li })), ...searchRing(matchesSearch(link.label)) }}
                      >
                        <div className="text-sm font-semibold transition-colors flex items-center gap-1.5" style={{ color: linkColor }}>
                          {link.icon && <span aria-hidden="true">{link.icon}</span>}{link.label}
                        </div>
                        {link.desc && <div className="text-xs mt-0.5" style={{ color: linkColor, opacity: 0.6 }}>{link.desc}</div>}
                      </div>
                    ))}
                  </>
                )}
              </div>
            ))}
            {mega.grid && mega.grid.items.length > 0 && (
              <div className="w-full">
                {mega.grid.heading && <div className="text-[11px] font-bold uppercase tracking-widest mb-3" style={{ color: linkColor, opacity: 0.5 }}>{mega.grid.heading}</div>}
                <div className="grid gap-x-6 gap-y-4" style={{ gridTemplateColumns: `repeat(${megaGridColumns}, minmax(0, 1fr))` }}>
                  {mega.grid.items.map((g, gi) => (
                    <div
                      key={gi}
                      className="cursor-pointer group"
                      onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(mega.id, { kind: "grid-item", gridIndex: gi }); } }}
                      onContextMenu={ctx(mega.id, { kind: "grid-item", gridIndex: gi })}
                      style={{ ...subRing(isSub(mega.id, { kind: "grid-item", gridIndex: gi })), ...searchRing(matchesSearch(g.title)) }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-7 h-7 rounded-md flex items-center justify-center text-sm shrink-0" style={{ background: hoverBg }} aria-hidden="true">{g.icon || "🔹"}</span>
                        <span className="text-sm font-semibold transition-colors" style={{ color: linkColor }}>{g.title}</span>
                      </div>
                      {g.desc && <div className="text-xs leading-snug pl-9" style={{ color: linkColor, opacity: 0.6 }}>{g.desc}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {mega.featured && (
              <div
                className="shrink-0 rounded-2xl p-5 flex flex-col text-white overflow-hidden"
                onClick={e => { if (editMode) { e.stopPropagation(); onSelectItem?.(mega.id, { kind: "featured" }); } }}
                onContextMenu={ctx(mega.id, { kind: "featured" })}
                style={{ width: 280, background: mega.featured.bg || "linear-gradient(135deg,#6366f1,#8b5cf6)", ...(editMode ? { cursor: "pointer" } : {}), ...subRing(isSub(mega.id, { kind: "featured" })) }}
              >
                {mega.featured.badge && <span className="self-start bg-white/90 text-gray-900 text-[11px] font-bold rounded-full px-2.5 py-1 mb-3">{mega.featured.badge}</span>}
                {mega.featured.image && <div className="w-16 h-16 rounded-full mb-3 bg-white/20 bg-cover bg-center" style={{ backgroundImage: `url(${mega.featured.image})` }} />}
                <div className="text-lg font-bold leading-snug mb-1">{mega.featured.title}</div>
                {mega.featured.desc && <div className="text-sm text-white/80 mb-4 leading-snug">{mega.featured.desc}</div>}
                {mega.featured.ctaLabel && <span className="mt-auto inline-flex items-center justify-center gap-1 bg-white text-gray-900 text-sm font-semibold rounded-lg px-4 py-2 self-start cursor-pointer">{mega.featured.ctaLabel} →</span>}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
