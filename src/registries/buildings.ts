import type { BuildingKind } from "@/types";

export interface BuildingBaseSpec {
  kind: BuildingKind;
  name: string;
  description: string;
  color: string;
  maxLevel: number;
}

export interface ServerLevelDef {
  cost: number;
  upgradeTimeSec: number;
  capacityMul: number;
  heatMul: number;
  incomePerSec: number;
  cashCap: number;
  usersCap: number;
}

export interface CacheLevelDef {
  cost: number;
  upgradeTimeSec: number;
  capacityMul: number;
}

export interface LoadBalancerLevelDef {
  cost: number;
  upgradeTimeSec: number;
  capacityMul: number;
}

export interface ServerSpec extends BuildingBaseSpec {
  kind: "server";
  levels: ServerLevelDef[];
}

export interface CacheSpec extends BuildingBaseSpec {
  kind: "cache";
  levels: CacheLevelDef[];
}

export interface LoadBalancerSpec extends BuildingBaseSpec {
  kind: "loadBalancer";
  levels: LoadBalancerLevelDef[];
}

export type BuildingSpec = ServerSpec | CacheSpec | LoadBalancerSpec;

export const BUILDING_SPECS: Record<BuildingKind, BuildingSpec> = {
  server: {
    kind: "server",
    name: "Server HQ",
    description: "The heart of the guild. Higher levels process more traffic, resist heat, store more and earn more cash.",
    color: "#5b8dd6",
    maxLevel: 5,
    levels: [
      { cost: 0, upgradeTimeSec: 0, capacityMul: 1.0, heatMul: 1.0, incomePerSec: 2, cashCap: 1000, usersCap: 6000 },
      { cost: 400, upgradeTimeSec: 60, capacityMul: 1.06, heatMul: 1.05, incomePerSec: 3, cashCap: 2000, usersCap: 9000 },
      { cost: 900, upgradeTimeSec: 180, capacityMul: 1.12, heatMul: 1.1, incomePerSec: 4, cashCap: 3500, usersCap: 14000 },
      { cost: 1800, upgradeTimeSec: 480, capacityMul: 1.18, heatMul: 1.15, incomePerSec: 6, cashCap: 5500, usersCap: 22000 },
      { cost: 3500, upgradeTimeSec: 900, capacityMul: 1.25, heatMul: 1.2, incomePerSec: 9, cashCap: 8000, usersCap: 35000 },
    ],
  },
  cache: {
    kind: "cache",
    name: "Cache",
    description: "Answers repeat requests before they reach the Server. Higher levels absorb more per second.",
    color: "#7ac74f",
    maxLevel: 5,
    levels: [
      { cost: 0, upgradeTimeSec: 0, capacityMul: 1.0 },
      { cost: 300, upgradeTimeSec: 45, capacityMul: 1.15 },
      { cost: 700, upgradeTimeSec: 120, capacityMul: 1.3 },
      { cost: 1400, upgradeTimeSec: 300, capacityMul: 1.45 },
      { cost: 2600, upgradeTimeSec: 600, capacityMul: 1.6 },
    ],
  },
  loadBalancer: {
    kind: "loadBalancer",
    name: "Load Balancer",
    description: "Spreads traffic across lanes. Higher levels multiply the Server's effective capacity.",
    color: "#f4a259",
    maxLevel: 5,
    levels: [
      { cost: 0, upgradeTimeSec: 0, capacityMul: 1.0 },
      { cost: 300, upgradeTimeSec: 45, capacityMul: 1.1 },
      { cost: 700, upgradeTimeSec: 120, capacityMul: 1.2 },
      { cost: 1400, upgradeTimeSec: 300, capacityMul: 1.3 },
      { cost: 2600, upgradeTimeSec: 600, capacityMul: 1.4 },
    ],
  },
};

export function getBuildingSpec(kind: BuildingKind): BuildingSpec {
  return BUILDING_SPECS[kind];
}

export function getServerLevel(level: number): ServerLevelDef {
  const levels = (BUILDING_SPECS.server as ServerSpec).levels;
  return levels[Math.max(0, Math.min(levels.length - 1, level - 1))];
}

export function getCacheLevel(level: number): CacheLevelDef {
  const levels = (BUILDING_SPECS.cache as CacheSpec).levels;
  return levels[Math.max(0, Math.min(levels.length - 1, level - 1))];
}

export function getLoadBalancerLevel(level: number): LoadBalancerLevelDef {
  const levels = (BUILDING_SPECS.loadBalancer as LoadBalancerSpec).levels;
  return levels[Math.max(0, Math.min(levels.length - 1, level - 1))];
}

export interface LeagueTier {
  name: string;
  minTrophies: number;
  color: string;
}

export interface MetaSpec {
  startCash: number;
  grid: { cols: number; rows: number };
  startBuildings: Array<{ kind: BuildingKind; x: number; y: number }>;
  victoryCashPerServed: number;
  rankOneCashBonus: number;
  trophiesByRank: [number, number, number];
  defeatTrophies: number;
  leagues: LeagueTier[];
  defaultGuildName: string;
}

export const META_SPEC: MetaSpec = {
  startCash: 300,
  grid: { cols: 9, rows: 5 },
  startBuildings: [
    { kind: "server", x: 4, y: 2 },
    { kind: "cache", x: 2, y: 2 },
    { kind: "loadBalancer", x: 3, y: 2 },
  ],
  victoryCashPerServed: 0.1,
  rankOneCashBonus: 150,
  trophiesByRank: [12, 5, 2],
  defeatTrophies: -6,
  leagues: [
    { name: "Bronze Guild", minTrophies: 0, color: "#b08d57" },
    { name: "Silver Guild", minTrophies: 60, color: "#9fb2c8" },
    { name: "Gold Guild", minTrophies: 150, color: "#f59e0b" },
    { name: "Global Guild", minTrophies: 300, color: "#22d3ee" },
  ],
  defaultGuildName: "Your Guild",
};
