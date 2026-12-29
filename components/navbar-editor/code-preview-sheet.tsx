"use client"

import * as React from "react"
import { useState, useMemo } from "react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Copy, Check, Download, FileCode, FileJson, FileText, Package } from "lucide-react"
import type { NavItem, AppearanceSettings } from "@/components/navbar-editor/types"
import type { SemanticMappings } from "@/lib/design-tokens"
import { buildExportBundle, type ExportFile } from "@/lib/exporters"
import { generateNavCode, stripIds } from "@/components/navbar-editor/code-gen"
import { cn } from "@/lib/utils"
import JSZip from "jszip"

type Format = "react" | "nextjs" | "html" | "tw4" | "tw3" | "config"

const FORMATS: { id: Format; label: string; icon: typeof FileCode }[] = [
  { id: "react", label: "React", icon: FileCode },
  { id: "nextjs", label: "Next.js", icon: FileCode },
  { id: "html", label: "HTML+CSS", icon: FileText },
  { id: "tw4", label: "TW v4", icon: FileCode },
  { id: "tw3", label: "TW v3", icon: FileCode },
  { id: "config", label: "Config", icon: FileJson },
]

export function CodePreviewSheet({
  open,
  onOpenChange,
  items,
  appearance,
  mappings,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: NavItem[]
  appearance: AppearanceSettings
  mappings: SemanticMappings
}) {
  const [format, setFormat] = useState<Format>("react")
  const [activeFile, setActiveFile] = useState(0)
  const [copied, setCopied] = useState(false)
  const [zipCopied, setZipCopied] = useState(false)

  const bundle = useMemo(() => {
    if (format === "config") return null
    return buildExportBundle(items, appearance, mappings, format)
  }, [format, items, appearance, mappings])

  const configCode = useMemo(() => generateNavCode(items, appearance, mappings), [items, appearance, mappings])
  const configJson = useMemo(() => JSON.stringify(stripIds(items), null, 2), [items])

  const files: ExportFile[] = format === "config"
    ? [
        { path: "navbar-config.ts", content: configCode, language: "ts" },
        { path: "nav-items.json", content: configJson, language: "json" },
      ]
    : (bundle?.files ?? [])

  const safeActive = Math.min(activeFile, files.length - 1)
  const activeContent = files[safeActive]?.content ?? ""

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(activeContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy!", err)
    }
  }

  const downloadZip = async () => {
    try {
      const zip = new JSZip()
      for (const f of files) zip.file(f.path, f.content)
      const blob = await zip.generateAsync({ type: "blob" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `navbar-${format}.zip`
      a.click()
      URL.revokeObjectURL(url)
      setZipCopied(true)
      setTimeout(() => setZipCopied(false), 2000)
    } catch (err) {
      console.error("Failed to create ZIP!", err)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl md:max-w-4xl overflow-y-auto">
        <SheetHeader className="mb-4">
          <SheetTitle className="text-2xl font-bold">Export Navigation</SheetTitle>
          <SheetDescription>
            Production-ready output in multiple formats. Copy a single file or download the full bundle as ZIP.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4 sm:px-6">
          {/* Format tabs */}
          <div className="flex bg-muted p-1 rounded-md border flex-wrap gap-1">
            {FORMATS.map(f => (
              <button
                key={f.id}
                onClick={() => { setFormat(f.id); setActiveFile(0); }}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-all",
                  format === f.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <f.icon className="w-3.5 h-3.5" />
                {f.label}
              </button>
            ))}
          </div>

          {/* File tabs + actions */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex gap-1 flex-wrap">
              {files.map((f, i) => (
                <button
                  key={f.path}
                  onClick={() => setActiveFile(i)}
                  className={cn(
                    "px-2.5 py-1 text-[11px] font-mono rounded border transition-all",
                    safeActive === i ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "border-border text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.path}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={copyToClipboard} className="flex items-center gap-2">
                {copied ? <><Check className="w-4 h-4 text-green-500" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy</>}
              </Button>
              <Button variant="outline" size="sm" onClick={downloadZip} className="flex items-center gap-2">
                {zipCopied ? <><Check className="w-4 h-4 text-green-500" /> Saved!</> : <><Package className="w-4 h-4" /> ZIP</>}
              </Button>
            </div>
          </div>

          {/* Code view */}
          <div className="relative rounded-xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden group">
            <div className="absolute top-0 left-0 right-0 h-10 bg-slate-900/50 border-b border-slate-800/50 flex items-center px-4">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-slate-800" />
                <div className="w-3 h-3 rounded-full bg-slate-800" />
                <div className="w-3 h-3 rounded-full bg-slate-800" />
              </div>
              <span className="ml-4 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                {files[safeActive]?.path ?? ""}
              </span>
            </div>
            <div className="p-4 sm:p-6 pt-14 max-h-[55vh] overflow-auto">
              <pre className="font-mono text-[13px] text-slate-300 leading-relaxed whitespace-pre">
                {activeContent}
              </pre>
            </div>
          </div>

          {/* Instructions */}
          {bundle && (
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-2 text-sm font-bold"><Download className="w-4 h-4" /> Integration</div>
              <pre className="font-mono text-xs text-muted-foreground whitespace-pre-wrap">{bundle.instructions}</pre>
            </div>
          )}
        </div>

        <div className="px-4 sm:px-6 pb-5 pt-1">
          <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto">Done</Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
