import type { BuildingInstance } from "@/types";
import { campus } from "./layoutModel";
type Tile = { x: number; y: number };
const key = (t: Tile) => t.x + ":" + t.y;
const steps = (a: Tile, b: Tile) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const planting = [
  [2, 4],
  [6, 0],
  [8, 2],
  [0, 1],
];
// Walk to a free tile beside each station. Recalculate when the layout changes.
export function patrol(buildings: BuildingInstance[], start: Tile, goal: Tile) {
  const occupied = new Set([
    ...buildings.map(key),
    ...planting.map(([x, y]) => key({ x, y })),
  ]);
  const open = campus(buildings).filter((t) => !occupied.has(key(t)));
  const queue = open.filter((t) => steps(t, start) === 1).map((t) => [t]);
  const seen = new Set(queue.map((p) => key(p[0])));
  for (const path of queue) {
    const last = path[path.length - 1];
    if (steps(last, goal) === 1) return path;
    for (const t of open) {
      if (steps(t, last) !== 1 || seen.has(key(t))) continue;
      seen.add(key(t));
      queue.push([...path, t]);
    }
  }
  return [];
}
export function construction(b: BuildingInstance, now: number) {
  if (b.upgradeEndsAt === null || b.upgradeStartedAt === null) return null;
  const seconds = Math.max(0, Math.ceil((b.upgradeEndsAt - now) / 1000));
  const progress = Math.max(
    0,
    Math.min(
      1,
      (now - b.upgradeStartedAt) /
        Math.max(1, b.upgradeEndsAt - b.upgradeStartedAt),
    ),
  );
  return {
    seconds,
    progress,
    stage: progress < 0.33 ? "Frame" : progress < 0.8 ? "Install" : "Test",
  };
}
