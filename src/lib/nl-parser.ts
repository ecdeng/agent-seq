import { TraceData } from "./types";
import { SYSTEM_PROMPT } from "./prompts";

const GEMINI_MODEL = "gemini-3.1-flash-lite-preview";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export async function parseNaturalLanguage(
  description: string,
  apiKey?: string
): Promise<TraceData> {
  if (apiKey) {
    return byokParse(description, apiKey);
  }
  return proxyParse(description);
}

async function byokParse(
  description: string,
  apiKey: string
): Promise<TraceData> {
  const response = await fetch(GEMINI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          parts: [{ text: description }],
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string } }).error?.message ||
        `API error: ${response.status}`
    );
  }

  const data = await response.json();
  return parseJSON(extractText(data));
}

async function proxyParse(description: string): Promise<TraceData> {
  const response = await fetch("/api/parse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string } }).error?.message ||
        `API error: ${response.status}`
    );
  }

  const data = await response.json();
  return parseJSON(extractText(data));
}

function extractText(data: unknown): string {
  const resp = data as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = resp.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("No text response from API");
  return text;
}

function parseJSON(text: string): TraceData {
  const cleaned = text
    .replace(/^```(?:json)?\n?/m, "")
    .replace(/\n?```$/m, "")
    .trim();
  return JSON.parse(cleaned) as TraceData;
}
