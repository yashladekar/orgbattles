import type { MetaState } from "@/types";
import { META_SPEC } from "@/registries/buildings";

const STORAGE_KEY = "orgbattles.meta.v1";

export function serializeMeta(meta: MetaState): string {
  return JSON.stringify(meta);
}

function ensureServerBuilding(meta: MetaState): MetaState {
  if (meta.buildings.some((b) => b.kind === "server")) return meta;
  const starter = META_SPEC.startBuildings.find((b) => b.kind === "server");
  if (!starter) return meta;
  const nextId =
    typeof meta.nextBuildingId === "number" && meta.nextBuildingId > 0
      ? meta.nextBuildingId
      : meta.buildings.length + 1;
  return {
    ...meta,
    buildings: [
      ...meta.buildings,
      {
        id: nextId,
        kind: "server" as const,
        level: 1,
        x: starter.x,
        y: starter.y,
        upgradeStartedAt: null,
        upgradeEndsAt: null,
      },
    ],
    nextBuildingId: nextId + 1,
  };
}

export function deserializeMeta(raw: string | null): MetaState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as MetaState;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.buildings)) {
      return null;
    }
    return ensureServerBuilding(parsed);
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
