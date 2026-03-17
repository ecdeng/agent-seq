"use client";

import { templates } from "@/lib/templates";
import { validateTraceJson, ValidationResult } from "@/lib/validate";
import { parseNaturalLanguage } from "@/lib/nl-parser";
import { useCallback, useEffect, useRef, useState } from "react";

type InputMode = "json" | "natural-language";

interface InputPanelProps {
  value: string;
  onChange: (json: string, validation: ValidationResult) => void;
}

export default function InputPanel({ value, onChange }: InputPanelProps) {
  const [error, setError] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string>("weather-lookup");
  const [mode, setMode] = useState<InputMode>("json");
  const [nlText, setNlText] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [byokOpen, setByokOpen] = useState(false);
  const [parsing, setParsing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleValidateAndEmit = useCallback(
    (text: string) => {
      const result = validateTraceJson(text);
      setError(result.error ?? null);
      onChange(text, result);
    },
    [onChange]
  );

  const handleChange = useCallback(
    (text: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        handleValidateAndEmit(text);
      }, 400);
      onChange(text, { valid: false });
    },
    [onChange, handleValidateAndEmit]
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function loadTemplate(id: string) {
    const tpl = templates.find((t) => t.id === id);
    if (!tpl) return;
    setSelectedTemplate(id);
    const json = JSON.stringify(tpl.data, null, 2);
    setMode("json");
    handleValidateAndEmit(json);
  }

  async function handleParseNL() {
    if (!nlText.trim()) return;
    setParsing(true);
    setError(null);
    try {
      const trace = await parseNaturalLanguage(
        nlText,
        apiKey.trim() || undefined
      );
      const json = JSON.stringify(trace, null, 2);
      setMode("json");
      handleValidateAndEmit(json);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Parse error";
      setError(msg);
    } finally {
      setParsing(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 px-3 py-2 dark:border-neutral-700">
        {/* Mode toggle */}
        <div className="flex rounded-md border border-neutral-300 dark:border-neutral-600">
          <button
            onClick={() => setMode("json")}
            className={`px-2 py-0.5 text-xs font-medium transition-colors ${
              mode === "json"
                ? "bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900"
                : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400"
            }`}
          >
            JSON
          </button>
          <button
            onClick={() => setMode("natural-language")}
            className={`px-2 py-0.5 text-xs font-medium transition-colors ${
              mode === "natural-language"
                ? "bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900"
                : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400"
            }`}
          >
            Natural Language
          </button>
        </div>

        {/* Template selector (JSON mode only) */}
        {mode === "json" && (
          <select
            value={selectedTemplate}
            onChange={(e) => loadTemplate(e.target.value)}
            className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-200"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} — {t.description}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Content area */}
      {mode === "json" ? (
        <div className="relative flex-1">
          <textarea
            value={value}
            onChange={(e) => handleChange(e.target.value)}
            spellCheck={false}
            className="h-full w-full resize-none bg-white p-3 font-mono text-sm leading-relaxed text-neutral-800 outline-none dark:bg-neutral-900 dark:text-neutral-200"
            placeholder="Paste trace JSON here..."
          />
        </div>
      ) : (
        <div className="flex flex-1 flex-col">
          {/* BYOK disclosure */}
          <div className="border-b border-neutral-200 px-3 py-2 dark:border-neutral-700">
            <button
              onClick={() => setByokOpen(!byokOpen)}
              className="flex w-full items-center gap-1.5 text-[11px] font-medium text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300"
            >
              <svg
                className={`h-3 w-3 transition-transform ${byokOpen ? "rotate-90" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              Use your own Gemini API key
            </button>
            {byokOpen && (
              <div className="mt-2 flex gap-1.5">
                <input
                  type={showApiKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-ant-..."
                  className="flex-1 rounded border border-neutral-300 bg-white px-2 py-1 font-mono text-xs text-neutral-800 outline-none focus:border-violet-400 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-200"
                />
                <button
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="rounded border border-neutral-300 px-2 py-1 text-[10px] text-neutral-500 hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-400 dark:hover:bg-neutral-700"
                >
                  {showApiKey ? "Hide" : "Show"}
                </button>
              </div>
            )}
          </div>

          {/* NL textarea */}
          <div className="relative flex-1">
            <textarea
              value={nlText}
              onChange={(e) => setNlText(e.target.value)}
              className="h-full w-full resize-none bg-white p-3 text-sm leading-relaxed text-neutral-800 outline-none dark:bg-neutral-900 dark:text-neutral-200"
              placeholder={`Describe an agent trace in plain English, e.g.:\n\nUser asks: "What's the weather in Tokyo?"\nAgent calls get_weather("Tokyo")\nget_weather returns 58°F, rainy\nAgent responds with the weather info`}
            />
          </div>

          {/* Generate button */}
          <div className="border-t border-neutral-200 px-3 py-2 dark:border-neutral-700">
            <button
              onClick={handleParseNL}
              disabled={parsing || !nlText.trim()}
              className="w-full rounded-md bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-40 dark:bg-violet-500 dark:hover:bg-violet-600"
            >
              {parsing ? "Converting..." : "Generate Diagram"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="border-t border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
          {error}
        </div>
      )}
    </div>
  );
}
