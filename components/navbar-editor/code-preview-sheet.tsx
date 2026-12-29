"use client"

import * as React from "react"
import { useState } from "react"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Copy, Check, Code as CodeIcon, FileJson } from "lucide-react"
import { CodePreviewSheetProps } from "./types"
import { cn } from "@/lib/utils"

export function CodePreviewSheet({
  open,
  onOpenChange,
  code,
  items,
}: CodePreviewSheetProps) {
  const [view, setView] = useState<"component" | "json">("component")
  const [copied, setCopied] = useState(false)

  const jsonCode = JSON.stringify(items, null, 2)
  const activeCode = view === "component" ? code : jsonCode

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(activeCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error("Failed to copy!", err)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-xl md:max-w-3xl overflow-y-auto">
        <SheetHeader className="mb-4">
          <SheetTitle className="text-2xl font-bold">Export Navigation</SheetTitle>
          <SheetDescription>
            Copy the configuration for your Next.js application or as raw JSON data.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-4 sm:px-6">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex bg-muted p-1 rounded-md border">
              <button
                onClick={() => setView("component")}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded transition-all",
                  view === "component" 
                    ? "bg-background text-foreground shadow-sm" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <CodeIcon className="w-3.5 h-3.5" />
                Component
              </button>
              <button
                onClick={() => setView("json")}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded transition-all",
                  view === "json" 
                    ? "bg-background text-foreground shadow-sm" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <FileJson className="w-3.5 h-3.5" />
                Raw JSON
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={copyToClipboard}
              className="flex items-center gap-2 min-w-[100px]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-500" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy Code
                </>
              )}
            </Button>
          </div>

          <div className="relative rounded-xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden group">
            <div className="absolute top-0 left-0 right-0 h-10 bg-slate-900/50 border-b border-slate-800/50 flex items-center px-4">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-slate-800" />
                <div className="w-3 h-3 rounded-full bg-slate-800" />
                <div className="w-3 h-3 rounded-full bg-slate-800" />
              </div>
              <span className="ml-4 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                {view === "component" ? "navbar-config.ts" : "navigation.json"}
              </span>
            </div>
            <div className="p-4 sm:p-6 pt-14 max-h-[60vh] overflow-auto">
              <pre className="font-mono text-[13px] text-slate-300 leading-relaxed whitespace-pre">
                {activeCode || "// No code generated yet..."}
              </pre>
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-6 pb-5 pt-1">
          <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Done
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
