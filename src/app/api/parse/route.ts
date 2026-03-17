import { NextRequest, NextResponse } from "next/server";
import { SYSTEM_PROMPT } from "@/lib/prompts";

const GEMINI_MODEL = "gemini-3.1-flash-lite-preview";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { description } = body as { description: string };

  if (!description?.trim()) {
    return NextResponse.json(
      { error: { message: "Description is required" } },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: { message: "Server API key not configured" } },
      { status: 500 }
    );
  }

  const geminiRes = await fetch(GEMINI_URL, {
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

  if (!geminiRes.ok) {
    const err = await geminiRes.json().catch(() => ({}));
    const message =
      (err as { error?: { message?: string } }).error?.message ||
      `Gemini API error: ${geminiRes.status}`;
    return NextResponse.json({ error: { message } }, { status: geminiRes.status });
  }

  const data = await geminiRes.json();
  return NextResponse.json(data);
}
