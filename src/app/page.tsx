"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import InputPanel from "@/components/InputPanel";
import DiagramPanel from "@/components/DiagramPanel";
import ExportToolbar from "@/components/ExportToolbar";
import ThemeToggle from "@/components/ThemeToggle";
import { TraceData } from "@/lib/types";
import { ValidationResult } from "@/lib/validate";
import { templates } from "@/lib/templates";
import { decodeTraceFromUrl } from "@/lib/sharing";

export default function Home() {
  const [jsonText, setJsonText] = useState("");
  const [trace, setTrace] = useState<TraceData | null>(null);
  const diagramRef = useRef<HTMLDivElement>(null);

  // On mount: check URL hash for shared trace, otherwise load default template
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.startsWith("#trace=")) {
      const decoded = decodeTraceFromUrl(hash);
      if (decoded) {
        setJsonText(JSON.stringify(decoded, null, 2));
        setTrace(decoded);
        return;
      }
    }
    // Default: load first template
    const defaultTemplate = templates[0];
    const json = JSON.stringify(defaultTemplate.data, null, 2);
    setJsonText(json);
    setTrace(defaultTemplate.data);
  }, []);

  const handleInputChange = useCallback((text: string, validation: ValidationResult) => {
    setJsonText(text);
    if (validation.valid && validation.data) {
      setTrace(validation.data);
    }
  }, []);

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-2 dark:border-neutral-700">
        <h1 className="text-sm font-semibold tracking-tight">
          Agent Trace Viewer
        </h1>
        <ThemeToggle />
      </header>

      {/* Main content */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Input panel */}
        <div className="flex h-1/3 flex-col border-b border-neutral-200 md:h-auto md:w-[420px] md:min-w-[320px] md:border-b-0 md:border-r dark:border-neutral-700">
          <InputPanel value={jsonText} onChange={handleInputChange} />
        </div>

        {/* Diagram panel */}
        <div className="flex min-h-0 flex-1 flex-col">
          <DiagramPanel trace={trace} diagramRef={diagramRef} />
        </div>
      </div>

      {/* Export toolbar */}
      <ExportToolbar trace={trace} diagramRef={diagramRef} />
    </div>
  );
}
