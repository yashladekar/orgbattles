import type { GamePhase } from "./simulation";

export type BuildingKind = "server" | "cache" | "loadBalancer";

export interface BuildingInstance {
  id: number;
  kind: BuildingKind;
  level: number;
  x: number;
  y: number;
  upgradeStartedAt: number | null;
  upgradeEndsAt: number | null;
}

export interface MetaState {
  version: number;
  guildName: string;
  cash: number;
  users: number;
  trophies: number;
  buildings: BuildingInstance[];
  nextBuildingId: number;
  lastSeenAt: number;
  shiftsPlayed: number;
  shiftWins: number;
  bestScore: number;
}

export interface ShiftOutcome {
  phase: GamePhase;
  usersServed: number;
  rank: number;
  score: number;
}

export interface ShiftRewardDelta {
  cash: number;
  users: number;
  trophies: number;
}
