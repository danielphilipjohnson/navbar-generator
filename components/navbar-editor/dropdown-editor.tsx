import { useEffect, useRef } from "react";
import { Pencil, X, ArrowLeft, Link2 } from "lucide-react";
import type { DropdownEditorProps, DropdownChild } from "./types";
import { InlineField } from "./inline-field";
import { subSelectionEquals } from "./store";

export function DropdownEditor({ item, onUpdate, onBack, selectedSub, onSelectSub }: DropdownEditorProps) {
  const children = item.children || [];
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selectedSub?.kind !== "child") return;
    rootRef.current?.querySelector(`[data-sub-key="child:${selectedSub.childId}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selectedSub]);

  const updateChild = (idx: number, field: keyof DropdownChild, val: string) => {
    const updated = children.map((c, i) =>
      i === idx ? { ...c, [field]: val } : c
    );
    onUpdate({ ...item, children: updated });
  };

  const removeChild = (idx: number) =>
    onUpdate({ ...item, children: children.filter((_, i) => i !== idx) });

  const addChild = () => onUpdate({
    ...item,
    children: [...children, { id: `${item.id}-${Date.now()}`, label: "New Link", href: "/new-link" }]
  });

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
      <div className="text-sm font-bold text-gray-900 mb-0.5 flex items-center gap-1.5"><Pencil size={13} className="text-indigo-400" /> {item.label}</div>
      <div className="text-[11px] text-gray-400 mb-3.5">Dropdown links</div>

      {children.map((child, idx) => {
        const selected = subSelectionEquals(selectedSub, { kind: "child", childId: child.id });
        return (
          <div
            key={child.id || idx}
            data-sub-key={`child:${child.id}`}
            onClick={() => onSelectSub?.({ kind: "child", childId: child.id })}
            className="bg-indigo-50/50 border rounded-lg p-2.5 pb-2 mb-2 transition-colors cursor-pointer"
            style={selected ? { borderColor: "#6366f1", boxShadow: "0 0 0 1px #6366f1", background: "#eef2ff" } : { borderColor: "#e0e7ff" }}
          >
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1"><Link2 size={10} /> Link {idx + 1}</span>
              <button
                onClick={e => { e.stopPropagation(); removeChild(idx); }}
                aria-label={`Remove link ${idx + 1}`}
                className="bg-transparent border-none cursor-pointer text-red-300 text-sm hover:text-red-400 transition-colors flex items-center"
              >
                <X size={13} />
              </button>
            </div>
            <InlineField label="Label" value={child.label} onChange={v => updateChild(idx, "label", v)} placeholder="Link label" />
            <InlineField label="URL" value={child.href} onChange={v => updateChild(idx, "href", v)} placeholder="/path" />
          </div>
        );
      })}

      <button
        onClick={addChild}
        className="w-full py-2 border border-dashed border-indigo-200 rounded-lg bg-transparent text-indigo-500 text-sm font-semibold cursor-pointer mt-1 hover:bg-indigo-50/50 hover:border-indigo-300 transition-all"
      >
        + Add Link
      </button>
    </div>
  );
}
