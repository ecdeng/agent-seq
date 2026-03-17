import { Step, MessageStep, StepDetail } from "./types";

export interface FlatMessageStep {
  index: number; // 1-based autonumber
  label: string;
  from: string;
  to: string;
  detail?: StepDetail;
}

/**
 * Recursively flatten trace steps to extract only message steps
 * in the order Mermaid autonumbers them. Notes, dividers, and
 * block wrappers (par/loop/alt/etc.) don't get numbers — only
 * message arrows do.
 */
export function flattenMessageSteps(steps: Step[]): FlatMessageStep[] {
  const result: FlatMessageStep[] = [];
  let counter = 0;

  function walk(steps: Step[]) {
    for (const step of steps) {
      const type = step.type ?? "message";

      switch (type) {
        case "message": {
          const s = step as MessageStep;
          counter++;
          result.push({
            index: counter,
            label: s.label,
            from: s.from,
            to: s.to,
            detail: s.detail,
          });
          break;
        }
        case "par": {
          const s = step as { branches: { steps: Step[] }[] };
          for (const branch of s.branches) {
            walk(branch.steps);
          }
          break;
        }
        case "loop":
        case "critical":
        case "break":
        case "rect": {
          const s = step as { steps: Step[] };
          walk(s.steps);
          break;
        }
        case "alt": {
          const s = step as { branches: { steps: Step[] }[] };
          for (const branch of s.branches) {
            walk(branch.steps);
          }
          break;
        }
        // note, divider — no autonumber, skip
      }
    }
  }

  walk(steps);
  return result;
}
