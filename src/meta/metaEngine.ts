import type {
  BuildingInstance,
  BuildingKind,
  MetaState,
  ShiftConfig,
  ShiftOutcome,
  ShiftRewardDelta,
  SimulationState,
} from "@/types";
import {
  META_SPEC,
  getBuildingSpec,
  getCacheLevel,
  getLoadBalancerLevel,
  getServerLevel,
  type LeagueTier,
} from "@/registries/buildings";

export function createInitialMeta(now: number): MetaState {
  return {
    version: 1,
    guildName: META_SPEC.defaultGuildName,
    cash: META_SPEC.startCash,
    users: 0,
    trophies: 0,
    buildings: META_SPEC.startBuildings.map((b, index) => ({
      id: index + 1,
      kind: b.kind,
      level: 1,
      x: b.x,
      y: b.y,
      upgradeStartedAt: null,
      upgradeEndsAt: null,
    })),
    nextBuildingId: META_SPEC.startBuildings.length + 1,
    lastSeenAt: now,
    shiftsPlayed: 0,
    shiftWins: 0,
    bestScore: 0,
  };
}

export function buildingLevel(meta: MetaState, kind: BuildingKind): number {
  return meta.buildings.find((b) => b.kind === kind)?.level ?? 1;
}

export function hasBuilding(meta: MetaState, kind: BuildingKind): boolean {
  return meta.buildings.some((b) => b.kind === kind);
}

export function serverCashCap(meta: MetaState): number {
  return getServerLevel(buildingLevel(meta, "server")).cashCap;
}

export function serverUsersCap(meta: MetaState): number {
  return getServerLevel(buildingLevel(meta, "server")).usersCap;
}

export function tickMeta(meta: MetaState, now: number): MetaState {
  const buildings = meta.buildings.map((b) => {
    if (b.upgradeEndsAt !== null && b.upgradeEndsAt <= now) {
      const maxLevel = getBuildingSpec(b.kind).maxLevel;
      return {
        ...b,
        level: Math.min(b.level + 1, maxLevel),
        upgradeStartedAt: null,
        upgradeEndsAt: null,
      };
    }
    return { ...b };
  });

  const serverBuilding = buildings.find((b) => b.kind === "server");
  const previous = meta.buildings.find((b) => b.kind === "server");
  let since = meta.lastSeenAt;
  let cash = meta.cash;
  if (serverBuilding) {
    const serverDef = getServerLevel(serverBuilding.level);
    if (previous?.upgradeEndsAt != null && previous.upgradeEndsAt <= now) {
      const before = getServerLevel(previous.level);
      const seconds = Math.max(0, previous.upgradeEndsAt - since) / 1000;
      cash = Math.min(before.cashCap, cash + before.incomePerSec * seconds);
      since = Math.max(since, previous.upgradeEndsAt);
    }
    cash = Math.min(serverDef.cashCap, cash + serverDef.incomePerSec * Math.max(0, now - since) / 1000);
  }

  return {
    ...meta,
    buildings,
    cash,
    lastSeenAt: Math.max(meta.lastSeenAt, now),
  };
}

export function startUpgrade(
  meta: MetaState,
  buildingId: number,
  now: number,
): { ok: boolean; meta: MetaState } {
  const target = meta.buildings.find((b) => b.id === buildingId);
  if (!target || target.upgradeEndsAt !== null) return { ok: false, meta };
  const spec = getBuildingSpec(target.kind);
  if (target.level >= spec.maxLevel) return { ok: false, meta };
  const nextDef = spec.levels[target.level];
  if (meta.cash < nextDef.cost) return { ok: false, meta };

  const buildings = meta.buildings.map((b) =>
    b.id === buildingId
      ? {
          ...b,
          upgradeStartedAt: now,
          upgradeEndsAt: now + nextDef.upgradeTimeSec * 1000,
        }
      : { ...b },
  );
  return {
    ok: true,
    meta: { ...meta, buildings, cash: meta.cash - nextDef.cost },
  };
}

export function repositionBuilding(
  meta: MetaState,
  buildingId: number,
  x: number,
  y: number,
): MetaState {
  const cx = Math.max(0, Math.min(META_SPEC.grid.cols - 1, Math.round(x)));
  const cy = Math.max(0, Math.min(META_SPEC.grid.rows - 1, Math.round(y)));
  const target = meta.buildings.find((b) => b.id === buildingId);
  if (!target) return meta;
  if (target.x === cx && target.y === cy) return meta;
  const occupied = meta.buildings.some(
    (b) => b.id !== buildingId && b.x === cx && b.y === cy,
  );
  if (occupied) return meta;
  return {
    ...meta,
    buildings: meta.buildings.map((b) =>
      b.id === buildingId ? { ...b, x: cx, y: cy } : { ...b },
    ),
  };
}

export const SHIFT_BLOCKED_REASON =
  "Shift blocked: your guild has no Server HQ. Reload the page to repair the base, or start a new guild.";

export function buildShiftConfig(meta: MetaState): ShiftConfig | null {
  if (!hasBuilding(meta, "server")) {
    return null;
  }

  const preplaced: ShiftConfig["preplaced"] = [];
  if (hasBuilding(meta, "cache")) preplaced.push("cache");
  if (hasBuilding(meta, "loadBalancer")) preplaced.push("loadBalancer");

  const serverDef = getServerLevel(buildingLevel(meta, "server"));
  return {
    preplaced,
    serverCapacityMul: serverDef.capacityMul,
    serverMaxHeatMul: serverDef.heatMul,
    cacheCapacityMul: hasBuilding(meta, "cache")
      ? getCacheLevel(buildingLevel(meta, "cache")).capacityMul
      : 1,
    lbCapacityMul: hasBuilding(meta, "loadBalancer")
      ? getLoadBalancerLevel(buildingLevel(meta, "loadBalancer")).capacityMul
      : 1,
  };
}

export function shiftOutcomeFrom(snapshot: SimulationState): ShiftOutcome {
  return {
    phase: snapshot.phase,
    usersServed: snapshot.resources.usersServed,
    rank: snapshot.world.rank,
    score: snapshot.resources.score,
  };
}

export function applyShiftResult(
  meta: MetaState,
  outcome: ShiftOutcome,
  now: number,
): { meta: MetaState; delta: ShiftRewardDelta } {
  const cashBefore = meta.cash;
  const usersBefore = meta.users;
  const trophiesBefore = meta.trophies;

  let cashGain = 0;
  let usersGain = 0;
  let trophiesDelta = 0;
  let wins = meta.shiftWins;
  let bestScore = meta.bestScore;

  if (outcome.phase === "victory") {
    const rankIndex = Math.max(0, Math.min(2, outcome.rank - 1));
    cashGain =
      Math.round(outcome.usersServed * META_SPEC.victoryCashPerServed) +
      (rankIndex === 0 ? META_SPEC.rankOneCashBonus : 0);
    usersGain = outcome.usersServed;
    trophiesDelta = META_SPEC.trophiesByRank[rankIndex];
    wins += 1;
    bestScore = Math.max(meta.bestScore, outcome.score);
  } else if (outcome.phase === "defeat") {
    trophiesDelta = META_SPEC.defeatTrophies;
  }

  const cash = Math.min(serverCashCap(meta), cashBefore + cashGain);
  const users = Math.min(serverUsersCap(meta), usersBefore + usersGain);
  const trophies = Math.max(0, trophiesBefore + trophiesDelta);

  const next: MetaState = {
    ...meta,
    cash,
    users,
    trophies,
    shiftsPlayed: meta.shiftsPlayed + 1,
    shiftWins: wins,
    bestScore,
    lastSeenAt: now,
  };

  return {
    meta: next,
    delta: {
      cash: cash - cashBefore,
      users: users - usersBefore,
      trophies: trophies - trophiesBefore,
    },
  };
}

export function leagueFor(meta: MetaState): LeagueTier {
  let current = META_SPEC.leagues[0];
  for (const league of META_SPEC.leagues) {
    if (meta.trophies >= league.minTrophies) current = league;
  }
  return current;
}

export function upgradeRemainingSec(building: BuildingInstance, now: number): number {
  if (building.upgradeEndsAt === null) return 0;
  return Math.max(0, (building.upgradeEndsAt - now) / 1000);
}
