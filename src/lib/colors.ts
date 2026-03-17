import { TraceData } from "./types";

// Role → color mapping (FR5.2)
// Each entry: [fill, stroke, text]
const ROLE_COLORS_LIGHT: Record<string, [string, string, string]> = {
  user:             ["#dbeafe", "#3b82f6", "#1e3a5f"],  // blue
  llm:              ["#ede9fe", "#8b5cf6", "#4c1d95"],  // purple
  tool:             ["#dcfce7", "#22c55e", "#14532d"],  // green
  "sub-agent":      ["#ffedd5", "#f97316", "#7c2d12"],  // orange
  "human-reviewer": ["#dbeafe", "#3b82f6", "#1e3a5f"],  // blue (actor)
  database:         ["#ccfbf1", "#14b8a6", "#134e4a"],  // teal
};

const ROLE_COLORS_DARK: Record<string, [string, string, string]> = {
  user:             ["#1e3a5f", "#60a5fa", "#dbeafe"],
  llm:              ["#2e1065", "#a78bfa", "#ede9fe"],
  tool:             ["#14532d", "#4ade80", "#dcfce7"],
  "sub-agent":      ["#431407", "#fb923c", "#ffedd5"],
  "human-reviewer": ["#1e3a5f", "#60a5fa", "#dbeafe"],
  database:         ["#134e4a", "#2dd4bf", "#ccfbf1"],
};

function getRole(p: TraceData["participants"][number]): string {
  if (p.role) return p.role;
  if (p.type === "actor") return "user";
  if (p.type === "database") return "database";
  return "";
}

export function applyParticipantColors(svgContainer: HTMLElement, trace: TraceData) {
  const isDark = document.documentElement.classList.contains("dark");
  const palette = isDark ? ROLE_COLORS_DARK : ROLE_COLORS_LIGHT;

  const svg = svgContainer.querySelector("svg");
  if (!svg) return;

  // Build label→colors map from participants
  const labelColors = new Map<string, [string, string, string]>();
  for (const p of trace.participants) {
    const role = getRole(p);
    const colors = palette[role];
    if (colors) labelColors.set(p.label, colors);
  }

  // Mermaid renders sequence diagram participants as text elements.
  // Strategy: find every <text> whose textContent matches a participant label,
  // then walk up to the nearest <g> and color any <rect>/<path>/<line> siblings,
  // plus the text itself. We track which <g> elements we've already styled
  // to avoid double-processing (each participant appears twice: top + bottom).
  const styledGroups = new Set<Element>();

  svg.querySelectorAll("text").forEach((textEl) => {
    const content = textEl.textContent?.trim();
    if (!content) return;

    const colors = labelColors.get(content);
    if (!colors) return;

    const [fill, stroke, textColor] = colors;

    // Walk up to find the containing <g> for this actor box
    const parentG = textEl.closest("g");
    if (!parentG || styledGroups.has(parentG)) return;
    styledGroups.add(parentG);

    // Style rects (participant boxes)
    parentG.querySelectorAll(":scope > rect").forEach((rect) => {
      rect.setAttribute("fill", fill);
      rect.setAttribute("stroke", stroke);
      rect.setAttribute("stroke-width", "1.5");
    });

    // Style the text label
    textEl.setAttribute("fill", textColor);

    // For actor type (stick figure), style the lines and circles
    parentG.querySelectorAll(":scope > line, :scope > circle").forEach((el) => {
      el.setAttribute("stroke", stroke);
    });
  });

  // Also style activation bars (the thin vertical rectangles on lifelines).
  // Mermaid gives these class "activation0", "activation1", etc.
  // We color them based on which participant column they appear in.
  // The lifelines are vertical dashed lines — activations sit on top of them.
  // For now, give all activations a subtle purple tint (LLM-like, since most
  // activations represent processing time).
  svg.querySelectorAll("rect.activation0, rect.activation1, rect.activation2").forEach((rect) => {
    const activationFill = isDark ? "#2e1065" : "#ede9fe";
    const activationStroke = isDark ? "#a78bfa" : "#8b5cf6";
    rect.setAttribute("fill", activationFill);
    rect.setAttribute("stroke", activationStroke);
  });
}
