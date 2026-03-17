import {
  TraceData,
  Step,
  MessageStep,
  NoteStep,
  ParStep,
  LoopStep,
  AltStep,
  CriticalStep,
  RectStep,
  DividerStep,
  BreakStep,
  Participant,
  ArrowType,
} from "./types";

const ARROW_MAP: Record<ArrowType, string> = {
  sync: "->>",
  async: "-)",
  response: "-->>",
};

function truncate(text: string, max = 60): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "…";
}

function escapeLabel(text: string): string {
  // Mermaid labels need certain chars escaped
  return text
    .replace(/;/g, "#59;")
    .replace(/\n/g, "<br/>")
    .replace(/—/g, "-")
    .replace(/–/g, "-")
    .replace(/"/g, "#quot;")
    .replace(/"/g, "#quot;")
    .replace(/'/g, "'")
    .replace(/'/g, "'");
}

function participantDeclaration(p: Participant): string {
  const label = escapeLabel(p.label);
  if (p.type === "actor") {
    return `    actor ${p.id} as ${label}`;
  }
  if (p.type === "database") {
    // Mermaid doesn't have native database participant, use participant with note
    return `    participant ${p.id} as ${label}`;
  }
  return `    participant ${p.id} as ${label}`;
}

function compileSteps(steps: Step[], indent = 4): string[] {
  const pad = " ".repeat(indent);
  const lines: string[] = [];

  for (const step of steps) {
    const type = step.type ?? "message";

    switch (type) {
      case "message": {
        const s = step as MessageStep;
        const arrow = ARROW_MAP[s.arrow] || "->>";
        const label = escapeLabel(truncate(s.label));
        lines.push(`${pad}${s.from}${arrow}${s.to}: ${label}`);
        if (s.activate) {
          lines.push(`${pad}activate ${s.to}`);
        }
        if (s.deactivate) {
          lines.push(`${pad}deactivate ${s.from}`);
        }
        break;
      }

      case "note": {
        const s = step as NoteStep;
        const over = s.over.join(", ");
        const text = escapeLabel(s.text);
        lines.push(`${pad}Note over ${over}: ${text}`);
        break;
      }

      case "par": {
        const s = step as ParStep;
        s.branches.forEach((branch, i) => {
          if (i === 0) {
            lines.push(`${pad}par ${escapeLabel(branch.label)}`);
          } else {
            lines.push(`${pad}and ${escapeLabel(branch.label)}`);
          }
          lines.push(...compileSteps(branch.steps, indent + 4));
        });
        lines.push(`${pad}end`);
        break;
      }

      case "loop": {
        const s = step as LoopStep;
        lines.push(`${pad}loop ${escapeLabel(s.label)}`);
        lines.push(...compileSteps(s.steps, indent + 4));
        lines.push(`${pad}end`);
        break;
      }

      case "alt": {
        const s = step as AltStep;
        s.branches.forEach((branch, i) => {
          if (i === 0) {
            lines.push(`${pad}alt ${escapeLabel(branch.condition)}`);
          } else {
            lines.push(`${pad}else ${escapeLabel(branch.condition)}`);
          }
          lines.push(...compileSteps(branch.steps, indent + 4));
        });
        lines.push(`${pad}end`);
        break;
      }

      case "critical": {
        const s = step as CriticalStep;
        lines.push(`${pad}critical ${escapeLabel(s.label)}`);
        lines.push(...compileSteps(s.steps, indent + 4));
        lines.push(`${pad}end`);
        break;
      }

      case "rect": {
        const s = step as RectStep;
        lines.push(`${pad}rect ${s.color}`);
        lines.push(...compileSteps(s.steps, indent + 4));
        lines.push(`${pad}end`);
        break;
      }

      case "divider": {
        const s = step as DividerStep;
        lines.push(`${pad}== ${escapeLabel(s.label)} ==`);
        break;
      }

      case "break": {
        const s = step as BreakStep;
        lines.push(`${pad}break ${escapeLabel(s.label)}`);
        lines.push(...compileSteps(s.steps, indent + 4));
        lines.push(`${pad}end`);
        break;
      }
    }
  }

  return lines;
}

export function compileToMermaid(trace: TraceData): string {
  const lines: string[] = [];

  lines.push("sequenceDiagram");
  lines.push("    autonumber");

  // Participant declarations
  for (const p of trace.participants) {
    lines.push(participantDeclaration(p));
  }

  lines.push("");

  // Steps
  lines.push(...compileSteps(trace.steps));

  return lines.join("\n");
}
