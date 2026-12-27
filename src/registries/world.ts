import type { ContractSpec, RivalClanSpec } from "@/types";

export interface WorldSpec {
  startCash: number;
  incomePerServed: number;
  campaignCost: number;
  campaignBoost: number;
  campaignDurationSec: number;
  contractFailTrustPenalty: number;
  rankBonuses: [number, number, number];
}

export const WORLD_SPEC: WorldSpec = {
  startCash: 500,
  incomePerServed: 0.2,
  campaignCost: 400,
  campaignBoost: 0.45,
  campaignDurationSec: 12,
  contractFailTrustPenalty: 6,
  rankBonuses: [1.25, 1.15, 1.0],
};

export const PLAYER_CLAN = {
  name: "Your Guild",
  color: "#34d399",
} as const;

export const RIVAL_CLANS: RivalClanSpec[] = [
  {
    id: "pixel-forge",
    name: "Pixel Forge",
    color: "#38bdf8",
    baseRatePerTick: 1.15,
    momentum: { atSec: 32, durationSec: 10, mult: 2.2 },
  },
  {
    id: "cloud-titans",
    name: "Cloud Titans",
    color: "#f87171",
    baseRatePerTick: 1.45,
    momentum: { atSec: 18, durationSec: 12, mult: 1.8 },
  },
];

export const CONTRACTS: ContractSpec[] = [
  {
    id: "mercury-retail",
    name: "Mercury Retail SLA",
    text: "Serve 420 users in 10s",
    color: "#34d399",
    offeredAtSec: 12,
    offerWindowSec: 4,
    durationSec: 10,
    targetUsers: 420,
    payoutCash: 450,
    scoreBonus: 0.08,
  },
  {
    id: "orbit-cloud",
    name: "Orbit Cloud Deal",
    text: "Serve 500 users in 10s",
    color: "#a78bfa",
    offeredAtSec: 30,
    offerWindowSec: 4,
    durationSec: 10,
    targetUsers: 500,
    payoutCash: 650,
    scoreBonus: 0.12,
  },
];
