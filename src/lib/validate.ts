import { TraceData } from "./types";

export interface ValidationResult {
  valid: boolean;
  error?: string;
  data?: TraceData;
}

export function validateTraceJson(input: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (e) {
    return {
      valid: false,
      error: `Invalid JSON: ${e instanceof Error ? e.message : "parse error"}`,
    };
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { valid: false, error: "Root must be a JSON object" };
  }

  const obj = parsed as Record<string, unknown>;

  if (!Array.isArray(obj.participants)) {
    return { valid: false, error: '"participants" must be an array' };
  }

  if (obj.participants.length === 0) {
    return { valid: false, error: '"participants" must not be empty' };
  }

  for (let i = 0; i < obj.participants.length; i++) {
    const p = obj.participants[i] as Record<string, unknown>;
    if (!p.id || typeof p.id !== "string") {
      return { valid: false, error: `Participant ${i}: "id" is required and must be a string` };
    }
    if (!p.label || typeof p.label !== "string") {
      return { valid: false, error: `Participant ${i}: "label" is required and must be a string` };
    }
  }

  if (!Array.isArray(obj.steps)) {
    return { valid: false, error: '"steps" must be an array' };
  }

  return { valid: true, data: parsed as TraceData };
}
