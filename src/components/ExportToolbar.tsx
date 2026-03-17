"use client";

import { useState } from "react";
import { TraceData } from "@/lib/types";
import { compileToMermaid } from "@/lib/compiler";
import { encodeTraceToUrl } from "@/lib/sharing";

interface ExportToolbarProps {
  trace: TraceData | null;
  diagramRef: React.RefObject<HTMLDivElement | null>;
}

export default function ExportToolbar({ trace, diagramRef }: ExportToolbarProps) {
  const [copied, setCopied] = useState<string | null>(null);

  function showCopied(label: string) {
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  }

  async function copyMermaid() {
    if (!trace) return;
    const syntax = compileToMermaid(trace);
    await navigator.clipboard.writeText(syntax);
    showCopied("mermaid");
  }

  async function copyLink() {
    if (!trace) return;
    const url = encodeTraceToUrl(trace);
    await navigator.clipboard.writeText(url);
    // Also update browser URL
    window.history.replaceState(null, "", url.slice(url.indexOf("#")));
    showCopied("link");
  }

  async function exportPng() {
    if (!diagramRef.current) return;
    const { toPng } = await import("html-to-image");
    const dataUrl = await toPng(diagramRef.current, {
      backgroundColor: document.documentElement.classList.contains("dark")
        ? "#171717"
        : "#ffffff",
    });
    const link = document.createElement("a");
    link.download = `${trace?.title ?? "trace"}.png`;
    link.href = dataUrl;
    link.click();
  }

  async function exportSvg() {
    if (!diagramRef.current) return;
    const svgEl = diagramRef.current.querySelector("svg");
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([svgData], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `${trace?.title ?? "trace"}.svg`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }

  const disabled = !trace;

  return (
    <div className="flex items-center gap-2 border-t border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-700 dark:bg-neutral-800">
      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
        Export
      </span>

      <button
        onClick={exportPng}
        disabled={disabled}
        className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-200 disabled:opacity-40 dark:border-neutral-600 dark:text-neutral-300 dark:hover:bg-neutral-700"
      >
        PNG
      </button>
      <button
        onClick={exportSvg}
        disabled={disabled}
        className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-200 disabled:opacity-40 dark:border-neutral-600 dark:text-neutral-300 dark:hover:bg-neutral-700"
      >
        SVG
      </button>
      <button
        onClick={copyMermaid}
        disabled={disabled}
        className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-200 disabled:opacity-40 dark:border-neutral-600 dark:text-neutral-300 dark:hover:bg-neutral-700"
      >
        {copied === "mermaid" ? "Copied!" : "Mermaid"}
      </button>
      <button
        onClick={copyLink}
        disabled={disabled}
        className="rounded border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-200 disabled:opacity-40 dark:border-neutral-600 dark:text-neutral-300 dark:hover:bg-neutral-700"
      >
        {copied === "link" ? "Copied!" : "Share Link"}
      </button>
    </div>
  );
}
