"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { TraceData } from "@/lib/types";
import { compileToMermaid } from "@/lib/compiler";
import { applyParticipantColors } from "@/lib/colors";
import { flattenMessageSteps, FlatMessageStep } from "@/lib/steps";
import { extractOverlayPositions, OverlayRect } from "@/lib/overlays";
import StepPopover from "./StepPopover";

interface DiagramPanelProps {
  trace: TraceData | null;
  diagramRef: React.RefObject<HTMLDivElement | null>;
}

export default function DiagramPanel({ trace, diagramRef }: DiagramPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mermaidReady, setMermaidReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scale, setScale] = useState(1);
  const renderIdRef = useRef(0);

  // Overlay state
  const [overlays, setOverlays] = useState<OverlayRect[]>([]);
  const [flatSteps, setFlatSteps] = useState<FlatMessageStep[]>([]);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);
  const [focusedOverlay, setFocusedOverlay] = useState<number>(0);

  function getMermaidTheme(): "dark" | "default" {
    return document.documentElement.classList.contains("dark") ? "dark" : "default";
  }

  function getMermaidConfig() {
    return {
      startOnLoad: false,
      theme: getMermaidTheme(),
      sequence: {
        showSequenceNumbers: true,
        actorMargin: 50,
        messageFontSize: 13,
        noteFontSize: 12,
        wrap: true,
        width: 200,
      },
      securityLevel: "strict" as const,
    };
  }

  useEffect(() => {
    import("mermaid").then((mod) => {
      mod.default.initialize(getMermaidConfig());
      setMermaidReady(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const computeOverlays = useCallback(() => {
    if (!diagramRef.current || !trace) return;
    // Small delay to ensure SVG is fully laid out
    requestAnimationFrame(() => {
      if (!diagramRef.current) return;
      const rects = extractOverlayPositions(diagramRef.current);
      setOverlays(rects);
    });
  }, [diagramRef, trace]);

  const renderDiagram = useCallback(async () => {
    if (!mermaidReady || !trace || !containerRef.current) return;

    const renderId = ++renderIdRef.current;
    try {
      const syntax = compileToMermaid(trace);
      const mermaid = (await import("mermaid")).default;
      mermaid.initialize(getMermaidConfig());

      const { svg } = await mermaid.render(`diagram-${renderId}`, syntax);

      if (renderId !== renderIdRef.current) return;

      if (diagramRef.current) {
        diagramRef.current.innerHTML = svg;
        applyParticipantColors(diagramRef.current, trace);
      }

      // Flatten steps and compute overlays
      setFlatSteps(flattenMessageSteps(trace.steps));
      setHoveredIndex(null);
      setPinnedIndex(null);

      // Compute overlay positions after paint
      setTimeout(computeOverlays, 50);

      setError(null);
    } catch (e) {
      if (renderId !== renderIdRef.current) return;
      setError(e instanceof Error ? e.message : "Render error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mermaidReady, trace, diagramRef, computeOverlays]);

  useEffect(() => {
    renderDiagram();
  }, [renderDiagram]);

  // Re-render on dark mode toggle
  useEffect(() => {
    if (!mermaidReady) return;
    const observer = new MutationObserver(() => {
      renderDiagram();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [mermaidReady, renderDiagram]);

  // Recompute overlay positions on zoom
  useEffect(() => {
    setTimeout(computeOverlays, 100);
  }, [scale, computeOverlays]);

  // Recompute overlay positions on scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handler = () => computeOverlays();
    container.addEventListener("scroll", handler, { passive: true });
    return () => container.removeEventListener("scroll", handler);
  }, [computeOverlays]);

  // Keyboard: Escape to dismiss, Tab to navigate, Enter to pin
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setPinnedIndex(null);
        setHoveredIndex(null);
        return;
      }

      if (e.key === "Tab" && overlays.length > 0) {
        e.preventDefault();
        setFocusedOverlay((prev) => {
          const next = e.shiftKey
            ? (prev - 1 + overlays.length) % overlays.length
            : (prev + 1) % overlays.length;
          setHoveredIndex(overlays[next].index);
          return next;
        });
        return;
      }

      if (e.key === "Enter" && hoveredIndex !== null) {
        e.preventDefault();
        setPinnedIndex((prev) => (prev === hoveredIndex ? null : hoveredIndex));
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [overlays, hoveredIndex]);

  // Click outside to dismiss pinned
  useEffect(() => {
    if (pinnedIndex === null) return;
    function onClick() {
      setPinnedIndex(null);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pinnedIndex]);

  const activeIndex = pinnedIndex ?? hoveredIndex;
  const activeStep = activeIndex != null
    ? flatSteps.find((s) => s.index === activeIndex)
    : null;
  const activeOverlay = activeIndex != null
    ? overlays.find((o) => o.index === activeIndex)
    : null;

  function zoomIn() {
    setScale((s) => Math.min(s + 0.25, 3));
  }
  function zoomOut() {
    setScale((s) => Math.max(s - 0.25, 0.25));
  }
  function zoomReset() {
    setScale(1);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-neutral-200 px-3 py-2 dark:border-neutral-700">
        <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          Diagram
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={zoomOut}
            className="rounded px-2 py-0.5 text-sm text-neutral-500 hover:bg-neutral-200 dark:text-neutral-400 dark:hover:bg-neutral-700"
          >
            −
          </button>
          <button
            onClick={zoomReset}
            className="rounded px-2 py-0.5 text-xs text-neutral-500 hover:bg-neutral-200 dark:text-neutral-400 dark:hover:bg-neutral-700"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            onClick={zoomIn}
            className="rounded px-2 py-0.5 text-sm text-neutral-500 hover:bg-neutral-200 dark:text-neutral-400 dark:hover:bg-neutral-700"
          >
            +
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative flex-1 overflow-auto bg-white p-4 dark:bg-neutral-900"
      >
        {error ? (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
            <strong>Render error:</strong> {error}
          </div>
        ) : !trace ? (
          <div className="flex h-full items-center justify-center text-sm text-neutral-400">
            Enter trace JSON to render a diagram
          </div>
        ) : null}

        <div
          ref={diagramRef}
          className="origin-top-left transition-transform"
          style={{ transform: `scale(${scale})` }}
        />

        {/* Invisible hit-target overlays */}
        {overlays.map((rect) => (
          <div
            key={rect.index}
            className="absolute cursor-pointer"
            style={{
              left: rect.x,
              top: rect.y,
              width: rect.width,
              height: rect.height,
            }}
            onMouseEnter={() => {
              if (pinnedIndex === null) setHoveredIndex(rect.index);
            }}
            onMouseLeave={() => {
              if (pinnedIndex === null) setHoveredIndex(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              setPinnedIndex((prev) =>
                prev === rect.index ? null : rect.index
              );
            }}
            role="button"
            tabIndex={-1}
            aria-label={`Step ${rect.index}`}
          />
        ))}

        {/* Popover */}
        {activeStep && activeOverlay && (
          <StepPopover
            step={activeStep}
            x={activeOverlay.x}
            y={activeOverlay.y}
            pinned={pinnedIndex !== null}
            onClose={() => {
              setPinnedIndex(null);
              setHoveredIndex(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
