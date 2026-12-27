import type { FeatureDef } from "@/types";

export const FEATURE_DEFS: Record<string, FeatureDef> = {
  "dark-mode": {
    id: "dark-mode",
    name: "Dark Mode",
    demandText: "Users are begging for Dark Mode.",
    color: "#b39df8",
    buildTicks: 180,
    trafficBoost: 0.25,
    trustBonus: 6,
    scoreMultiplier: 1.2,
    techDebt: 1,
    bugRatePerTick: 0.0012,
  },
  search: {
    id: "search",
    name: "Smart Search",
    demandText: "Customers can't find products — they want Smart Search.",
    color: "#5bc0de",
    buildTicks: 210,
    trafficBoost: 0.35,
    trustBonus: 4,
    scoreMultiplier: 1.25,
    techDebt: 1,
    bugRatePerTick: 0.0014,
  },
  payments: {
    id: "payments",
    name: "Instant Payments",
    demandText: "Checkout is slow — users demand Instant Payments.",
    color: "#f4a259",
    buildTicks: 240,
    trafficBoost: 0.45,
    trustBonus: 8,
    scoreMultiplier: 1.35,
    techDebt: 2,
    bugRatePerTick: 0.0018,
  },
};

export interface DemandScheduleEntry {
  atSec: number;
  featureId: string;
}

export interface ProductSpec {
  demandSchedule: DemandScheduleEntry[];
  buildSlots: number;
  bugSlaTicks: number;
  bugTrustPenalty: number;
  debtBugRateFactor: number;
}

export const PRODUCT_SPEC: ProductSpec = {
  demandSchedule: [
    { atSec: 8, featureId: "dark-mode" },
    { atSec: 25, featureId: "search" },
    { atSec: 42, featureId: "payments" },
  ],
  buildSlots: 1,
  bugSlaTicks: 450,
  bugTrustPenalty: 6,
  debtBugRateFactor: 0.35,
};
