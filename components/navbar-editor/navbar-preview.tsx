import type * as React from "react";
import { useState } from "react";
import type { NavbarPreviewProps, DropdownNavItem, MegaNavItem } from "./types";

export function NavbarPreview({ items, activeMenu, setActiveMenu, appearance }: NavbarPreviewProps) {
  const { logo, brandColor, fontSize, height, unit } = appearance;
  const sized = `${fontSize}${unit}`;
  const navHeight = `${height}${unit}`;
  const logoDot = logo.endsWith(".") ? "." : "";
  const logoBase = logoDot ? logo.slice(0, -1) : logo;
  const [dropdownLeft, setDropdownLeft] = useState<number | null>(null);

  const toggleMenu = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    if (activeMenu === id) {
      setActiveMenu(null);
      return;
    }
    setDropdownLeft(e.currentTarget.getBoundingClientRect().left);
    setActiveMenu(id);
  };

  return (
    <div className="relative font-sans">
      <nav
        className="bg-white border-b border-gray-200 px-4 sm:px-8 flex items-center justify-between relative z-10"
        style={{ height: navHeight }}
      >
        <div className="font-extrabold text-xl text-gray-950 tracking-tighter shrink-0">
          {logoBase}
          {logoDot && <span style={{ color: brandColor }}>{logoDot}</span>}
        </div>
        <div className="flex items-center gap-4 overflow-x-auto">
          {items.map((item) => (
            <div key={item.id} className="relative">
              {item.isCta ? (
                <button
                  className="text-white border-none rounded-lg px-[18px] py-2 font-semibold cursor-pointer ml-2 transition-opacity hover:opacity-90"
                  style={{ backgroundColor: brandColor, fontSize: sized }}
                >
                  {item.label}
                </button>
              ) : (
                <button
                  onClick={(e) => toggleMenu(e, item.id)}
                  className={`border-none rounded-md px-[14px] py-2 font-medium cursor-pointer flex items-center gap-1 transition-colors ${
                    activeMenu === item.id
                      ? "bg-indigo-50 text-gray-900"
                      : "bg-transparent text-gray-900 hover:bg-gray-50"
                  }`}
                  style={{ fontSize: sized }}
                >
                  {item.label}
                  {(item.type === "dropdown" || item.type === "mega") && (
                    <span className="text-[10px] opacity-50 mt-0.5">▾</span>
                  )}
                </button>
              )}

              {/* Dropdown — fixed so the links row's overflow-x-auto can't clip it */}
              {activeMenu === item.id && item.type === "dropdown" && dropdownLeft !== null && (
                <div
                  className="fixed bg-white border border-gray-200 rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] min-w-[200px] overflow-hidden z-[100]"
                  style={{ top: `calc(${navHeight} + 9px)`, left: dropdownLeft }}
                >
                  {(item as DropdownNavItem).children?.map((child) => (
                    <div
                      key={child.id}
                      className="px-4 py-2.5 text-sm text-gray-700 cursor-pointer border-b border-gray-100 last:border-none font-medium hover:bg-gray-50 transition-colors"
                    >
                      {child.label}
                    </div>
                  ))}
                </div>
              )}

              {/* Mega Menu */}
              {activeMenu === item.id && item.type === "mega" && (
                <div
                  className="fixed left-0 right-0 bg-white border-b border-gray-200 shadow-[0_8px_30px_rgba(0,0,0,0.1)] z-[100] px-4 sm:px-[60px] py-7 flex flex-wrap gap-6 sm:gap-[60px] max-h-[70vh] overflow-y-auto"
                  style={{ top: `calc(${navHeight} + 1px)` }}
                >
                  {(item as MegaNavItem).columns?.map((col, ci) => (
                    <div key={ci}>
                      <div className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-3">
                        {col.heading}
                      </div>
                      {col.links.map((link, li) => (
                        <div key={li} className="mb-2.5 cursor-pointer group">
                          <div className="text-sm font-semibold text-gray-900 group-hover:text-indigo-500 transition-colors">
                            {link.label}
                          </div>
                          {link.desc && (
                            <div className="text-xs text-gray-500 mt-0.5 group-hover:text-gray-600 transition-colors">
                              {link.desc}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </nav>
    </div>
  );
}
