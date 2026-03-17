export type ParticipantType = "actor" | "participant" | "database";
export type ParticipantRole =
  | "llm"
  | "tool"
  | "sub-agent"
  | "human-reviewer"
  | "user";

export interface Participant {
  id: string;
  label: string;
  type: ParticipantType;
  role?: ParticipantRole;
}

export type ArrowType = "sync" | "async" | "response";

export interface StepDetail {
  input?: unknown;
  output?: unknown;
  latency_ms?: number | null;
  metadata?: Record<string, unknown>;
}

export interface MessageStep {
  type?: "message";
  from: string;
  to: string;
  label: string;
  arrow: ArrowType;
  activate?: boolean;
  deactivate?: boolean;
  detail?: StepDetail;
}

export interface NoteStep {
  type: "note";
  over: string[];
  text: string;
}

export interface ParStep {
  type: "par";
  label?: string;
  branches: { label: string; steps: Step[] }[];
}

export interface LoopStep {
  type: "loop";
  label: string;
  steps: Step[];
  condition?: string;
}

export interface AltStep {
  type: "alt";
  branches: { condition: string; steps: Step[] }[];
}

export interface CriticalStep {
  type: "critical";
  label: string;
  steps: Step[];
}

export interface RectStep {
  type: "rect";
  color: string;
  steps: Step[];
}

export interface DividerStep {
  type: "divider";
  label: string;
}

export interface BreakStep {
  type: "break";
  label: string;
  steps: Step[];
}

export type Step =
  | MessageStep
  | NoteStep
  | ParStep
  | LoopStep
  | AltStep
  | CriticalStep
  | RectStep
  | DividerStep
  | BreakStep;

export interface TraceData {
  title?: string;
  participants: Participant[];
  steps: Step[];
}
