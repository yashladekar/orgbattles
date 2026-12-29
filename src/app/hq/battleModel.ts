import type { MetaState, PacketKind } from "@/types";
import { freshGuild } from "./forecast";
import { campus, deployment } from "./layoutModel";
import { SimulationEngine } from "@/simulation/engine";
import { TICKS_PER_SEC as tps } from "@/simulation/constants";
import { getBuildingSpec } from "@/registries/buildings";

export const perks = [
  {
    name: "Repeat visits",
    kind: "repeat",
    start: 12,
    end: 40,
    rate: 20,
    cost: 30,
  },
  { name: "Search rush", kind: "new", start: 18, end: 32, rate: 24, cost: 50 },
  {
    name: "Checkout rush",
    kind: "new",
    start: 30,
    end: 42,
    rate: 35,
    cost: 70,
  },
] as const;
export function cost(mask: number) {
  return perks.reduce((sum, p, i) => sum + (mask & (1 << i) ? p.cost : 0), 0);
}
// A challenge includes only tower placement, levels, optional events and project defenses.
export function blueprint(m: MetaState, mask = 0, tools = 0) {
  return (
    "OB1-" +
    freshGuild(0)
      .buildings.map(({ kind }) => {
        const b = m.buildings.find((b) => b.kind === kind)!;
        return "" + b.level + b.x + b.y;
      })
      .join("") +
    "-" +
    mask +
    (tools ? "-" + tools : "")
  );
}
export function readChallenge(code: string) {
  const match = /^OB1-(\d{9})-([0-6])(?:-([1-6]))?$/.exec(
    code.trim().toUpperCase(),
  );
  if (!match) return null;
  const m = freshGuild(0);
  for (const [i, b] of m.buildings.entries()) {
    const [level, x, y] = match[1]
      .slice(3 * i, 3 * i + 3)
      .split("")
      .map(Number);
    if (!level || level > getBuildingSpec(b.kind).maxLevel) return null;
    Object.assign(b, { level, x, y });
  }
  const tiles = campus(m.buildings);
  if (
    m.buildings.some((b) => !tiles.some((t) => t.x === b.x && t.y === b.y)) ||
    new Set(m.buildings.map((b) => b.x + "," + b.y)).size !== 3 ||
    !deployment(m)
  )
    return null;
  return { m, mask: Number(match[2]), tools: Number(match[3] ?? 0) };
}
export const rivals = [
  ["Pixel Post", "OB1-162112120-0"],
  ["Orbit Shop", "OB1-262212142-0"],
  ["Atlas Cloud", "OB1-345212243-0"],
] as const;

// Feed fictional customer visits into a private copy of the standard shift.
export function playBattle(target: MetaState, mask: number, tools = 0) {
  const config = deployment(target);
  if (!config || !Number.isInteger(mask) || mask < 1 || mask > 6) return [];
  const engine = new SimulationEngine(107, config),
    s = engine.state;
  const frames = [];
  let peak = 0,
    hits = 0,
    served = 0,
    lost = 0;
  engine.events.on("PACKET_ABSORBED", () => hits++);
  engine.events.on("PACKET_SERVED", () => served++);
  engine.events.on("PACKET_FAILED", () => lost++);
  function visit(kind: PacketKind) {
    s.packets.push({
      id: s.nextId++,
      kind,
      progress: 0,
      speedPerTick: 0.011,
      status: "traveling",
      processTicksLeft: 0,
    });
  }
  while (s.phase === "running" && s.tick <= s.totalTicks) {
    const time = s.tick / tps;
    perks.forEach((p, i) => {
      if (!(mask & (1 << i)) || time < p.start || time >= p.end) return;
      const rate = tools & (1 << i) ? p.rate / 2 : p.rate;
      const count =
        Math.floor(((s.tick + 1) * rate) / tps) -
        Math.floor((s.tick * rate) / tps);
      for (let j = 0; j < count; j++) visit(p.kind);
    });
    engine.tick();
    peak = Math.max(peak, s.server.heat / config.serverMaxHeatMul);
    if ((s.tick % tps === 0 && s.tick < s.totalTicks) || s.phase !== "running")
      frames.push({
        hits,
        served,
        lost,
        time: Math.min(s.tick, s.totalTicks) / tps,
        heat: Math.round(s.server.heat / config.serverMaxHeatMul),
        peak: Math.round(peak),
        users: s.resources.usersServed,
        trust: Math.round(s.resources.trust),
        phase: engine.snapshot().phase,
      });
  }
  return frames;
}

export function breachStars(frame: {
  phase: string;
  peak: number;
  trust: number;
}) {
  if (frame.phase === "defeat") return 3;
  if (frame.peak >= 85 || frame.trust <= 70) return 2;
  if (frame.peak >= 60 || frame.trust <= 90) return 1;
  return 0;
}
