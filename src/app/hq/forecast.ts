import { deployment } from "./layoutModel";
import { SimulationEngine } from "@/simulation/engine";
import { TICKS_PER_SEC } from "@/simulation/constants";
import { createInitialMeta, repositionBuilding } from "@/meta/metaEngine";
import { getBuildingSpec } from "@/registries/buildings";
import type { MetaState, BuildingInstance } from "@/types";

export function freshGuild(now: number) {
  let m = createInitialMeta(now);
  for (const b of m.buildings) {
    const [x, y] = { server: [6, 2], cache: [1, 2], loadBalancer: [2, 0] }[
      b.kind
    ];
    m = repositionBuilding(m, b.id, x, y);
  }
  return m;
}
// Compare identical demand without changing the live guild or awarding shift rewards.
export function preview(
  meta: MetaState,
  upgrade?: BuildingInstance,
  without?: "cache" | "loadBalancer",
) {
  const buildings = meta.buildings.map((b) =>
    b.id === upgrade?.id
      ? { ...b, level: Math.min(getBuildingSpec(b.kind).maxLevel, b.level + 1) }
      : b,
  );
  const config = deployment({ ...meta, buildings });
  if (!config) return [];
  if (without) config.preplaced = config.preplaced.filter((k) => k !== without);
  const engine = new SimulationEngine(107, config);
  const frames = [];
  while (
    engine.state.phase === "running" &&
    engine.state.tick <= engine.state.totalTicks
  ) {
    engine.tick();
    const s = engine.state;
    if (
      (s.tick % TICKS_PER_SEC === 0 && s.tick < s.totalTicks) ||
      s.phase !== "running"
    )
      frames.push({
        time: Math.min(s.tick, s.totalTicks) / TICKS_PER_SEC,
        users: s.resources.usersServed,
        heat: Math.round(s.server.heat),
        trust: Math.round(s.resources.trust),
        phase: s.phase,
      });
  }
  return frames;
}
