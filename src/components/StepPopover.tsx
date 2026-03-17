"use client";

import { FlatMessageStep } from "@/lib/steps";

interface StepPopoverProps {
  step: FlatMessageStep;
  x: number;
  y: number;
  pinned: boolean;
  onClose: () => void;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2);
}

export default function StepPopover({ step, x, y, pinned, onClose }: StepPopoverProps) {
  const detail = step.detail;

  return (
    <div
      className="pointer-events-auto absolute z-50 w-[380px] rounded-lg border border-neutral-200 bg-white shadow-xl dark:border-neutral-700 dark:bg-neutral-800"
      style={{
        left: x,
        top: y + 28,
      }}
      onClick={(e) => e.stopPropagation()}
      onMouseLeave={() => {
        if (!pinned) onClose();
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-100 px-3 py-2 dark:border-neutral-700">
        <div className="flex items-center gap-2">
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-100 text-[11px] font-bold text-violet-700 dark:bg-violet-900 dark:text-violet-300">
            {step.index}
          </span>
          <span className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
            {step.from} → {step.to}
          </span>
        </div>
        {pinned && (
          <button
            onClick={onClose}
            className="rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-700 dark:hover:text-neutral-300"
            aria-label="Close"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3.5 3.5L10.5 10.5M3.5 10.5L10.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Label */}
      <div className="border-b border-neutral-100 px-3 py-2 dark:border-neutral-700">
        <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Label</div>
        <div className="mt-0.5 text-sm text-neutral-800 dark:text-neutral-200">
          {step.label}
        </div>
      </div>

      {/* Detail fields */}
      {detail && (
        <div className="max-h-[320px] overflow-auto">
          {detail.input !== undefined && detail.input !== null && (
            <div className="border-b border-neutral-100 px-3 py-2 dark:border-neutral-700">
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Input</div>
              <pre className="mt-1 max-h-[120px] overflow-auto whitespace-pre-wrap rounded bg-neutral-50 p-2 font-mono text-xs text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                {formatValue(detail.input)}
              </pre>
            </div>
          )}

          {detail.output !== undefined && detail.output !== null && (
            <div className="border-b border-neutral-100 px-3 py-2 dark:border-neutral-700">
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">Output</div>
              <pre className="mt-1 max-h-[120px] overflow-auto whitespace-pre-wrap rounded bg-neutral-50 p-2 font-mono text-xs text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                {formatValue(detail.output)}
              </pre>
            </div>
          )}

          {/* Latency + Metadata row */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 py-2">
            {detail.latency_ms != null && (
              <div>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">Latency </span>
                <span className="text-xs font-medium text-neutral-700 dark:text-neutral-200">
                  {detail.latency_ms}ms
                </span>
              </div>
            )}
            {detail.metadata &&
              Object.entries(detail.metadata).map(([key, value]) => (
                <div key={key}>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">{key} </span>
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-200">
                    {String(value)}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {!detail && (
        <div className="px-3 py-3 text-xs text-neutral-400">No detail data for this step.</div>
      )}

      {pinned && (
        <div className="border-t border-neutral-100 px-3 py-1.5 text-[10px] text-neutral-400 dark:border-neutral-700">
          Click anywhere or press Esc to dismiss
        </div>
      )}
    </div>
  );
}
