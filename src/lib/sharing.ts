import lzString from "lz-string";
import { TraceData } from "./types";

export function encodeTraceToUrl(trace: TraceData): string {
  const json = JSON.stringify(trace);
  const compressed = lzString.compressToEncodedURIComponent(json);
  const base = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
  return `${base}#trace=${compressed}`;
}

export function decodeTraceFromUrl(hash: string): TraceData | null {
  try {
    const prefix = "#trace=";
    if (!hash.startsWith(prefix)) return null;
    const compressed = hash.slice(prefix.length);
    const json = lzString.decompressFromEncodedURIComponent(compressed);
    if (!json) return null;
    return JSON.parse(json) as TraceData;
  } catch {
    return null;
  }
}
