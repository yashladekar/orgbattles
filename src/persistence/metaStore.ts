import type { MetaState } from "@/types";

const STORAGE_KEY = "orgbattles.meta.v1";

export function serializeMeta(meta: MetaState): string {
  return JSON.stringify(meta);
}

export function deserializeMeta(raw: string | null): MetaState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as MetaState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.buildings)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function loadMeta(): MetaState | null {
  if (typeof window === "undefined") return null;
  try {
    return deserializeMeta(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveMeta(meta: MetaState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeMeta(meta));
  } catch {
    // storage unavailable — meta stays in memory for this session
  }
}

export function clearMeta(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
