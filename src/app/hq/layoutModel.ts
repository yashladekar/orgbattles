import type { BuildingInstance, MetaState } from "@/types";
import { buildShiftConfig } from "@/meta/metaEngine";
import { META_SPEC } from "@/registries/buildings";

const distance = (a: BuildingInstance, b: BuildingInstance) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const range = 6;
export function campus(buildings: BuildingInstance[]) {
  const level = buildings.find((b) => b.kind === "server")?.level ?? 1;
  const { cols, rows } = META_SPEC.grid;
  const tiles = Array.from({ length: cols * rows }, (_, i) => ({
    x: i % cols,
    y: Math.floor(i / cols),
  }));
  // Additional service decks sit outside the original roof; never displace old saves.
  for (let y = rows; y < rows + Math.min(2, level - 1); y++)
    for (let x = 3; x <= 6; x++) tiles.push({ x, y });
  return tiles;
}
export function relocate(meta: MetaState, id: number, x: number, y: number) {
  if (
    !campus(meta.buildings).some((t) => t.x === x && t.y === y) ||
    meta.buildings.some((b) => b.x === x && b.y === y) ||
    !meta.buildings.some((b) => b.id === id)
  )
    return meta;
  return {
    ...meta,
    buildings: meta.buildings.map((b) => (b.id === id ? { ...b, x, y } : b)),
  };
}
export function network(buildings: BuildingInstance[]) {
  const path = ["cache", "loadBalancer", "server"].flatMap((k) =>
    buildings.filter((b) => b.kind === k),
  );
  const links = path
    .slice(1)
    .map((to, i) => ({ from: path[i], to, length: distance(path[i], to) }));
  const server = path.find((b) => b.kind === "server");
  const vents = !!server && server.y >= META_SPEC.grid.rows;
  const neighbors = server
    ? path.filter((b) => b !== server && distance(b, server) === 1).length
    : 0;
  const cooling = (vents ? 20 : 0) - neighbors * 15;
  const broken = links.some((l) => l.length > range);
  const delay = links.reduce(
    (sum, l) => sum + Math.max(0, l.length - 3) * 4,
    0,
  );
  const efficiency = 100 - delay * 2 + Math.min(0, cooling);
  return { links, broken, delay, cooling, efficiency, vents, neighbors };
}
export function deployment(meta: MetaState) {
  const config = buildShiftConfig(meta);
  if (!config) return null;
  const { cooling, efficiency, broken } = network(meta.buildings);
  if (broken) return null;
  // Represent simulated cable delays and thermal throttling through existing shift modifiers.
  config.serverCapacityMul *= efficiency / 100;
  config.serverMaxHeatMul *= 1 + cooling / 100;
  return config;
}
