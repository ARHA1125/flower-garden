"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Home, Sparkles, X } from "lucide-react";
import { TEMPLATE_REGISTRY } from "@/templates/registry";

const QUICK_PRESETS = ["gold", "rose", "navy", "forest"] as const;

export default function DevTemplateShortcut() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const inTemplate = pathname.startsWith("/templates/");
  const activeTemplate = TEMPLATE_REGISTRY.find(
    (tpl) => tpl.route === pathname
  );
  const showQuickPresets =
    inTemplate && (!activeTemplate || activeTemplate.presets.length > 1);

  return (
    <div className="fixed right-3 top-3 z-[60] font-sans text-xs">
      {open ? (
        <div className="w-64 rounded-xl border border-stone-700 bg-stone-950/95 p-3 text-stone-100 shadow-xl backdrop-blur-sm">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <span className="inline-flex items-center gap-1.5 font-semibold tracking-wide text-amber-300">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Dev Shortcuts
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close dev shortcut panel"
              className="flex h-6 w-6 items-center justify-center rounded-md text-stone-400 hover:bg-stone-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5 space-y-1.5">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                pathname === "/"
                  ? "bg-stone-800 font-semibold text-white"
                  : "text-stone-300 hover:bg-stone-900 hover:text-white"
              }`}
            >
              <Home className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Flower Garden Storefront</span>
            </Link>

            {TEMPLATE_REGISTRY.map((tpl) => {
              const active = pathname === tpl.route;
              return (
                <Link
                  key={tpl.slug}
                  href={tpl.route}
                  onClick={() => setOpen(false)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors ${
                    active
                      ? "bg-amber-500/20 font-semibold text-amber-200"
                      : "text-stone-300 hover:bg-stone-900 hover:text-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 truncate">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                    <span className="truncate">{tpl.name}</span>
                  </span>
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium uppercase text-amber-300">
                    {tpl.tier}
                  </span>
                </Link>
              );
            })}
          </div>

          {showQuickPresets && (
            <div className="mt-3 border-t border-stone-800 pt-2.5">
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-stone-400">
                Quick Theme Preset
              </p>
              <div className="grid grid-cols-4 gap-1">
                {QUICK_PRESETS.map((preset) => (
                  <Link
                    key={preset}
                    href={`${pathname}?theme=${preset}`}
                    onClick={() => setOpen(false)}
                    className="rounded-md border border-stone-700 bg-stone-900 px-1.5 py-1 text-center text-[11px] capitalize text-stone-200 hover:border-amber-400 hover:text-amber-200"
                  >
                    {preset}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open development template shortcuts"
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-700/80 bg-stone-950/85 px-3 py-1.5 font-medium text-stone-100 shadow-md backdrop-blur-sm transition-colors hover:border-amber-400 hover:text-amber-200"
        >
          <Layers className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>Dev: {inTemplate ? "Template" : "Storefront"}</span>
        </button>
      )}
    </div>
  );
}
