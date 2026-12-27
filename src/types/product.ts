export interface FeatureDef {
  id: string;
  name: string;
  demandText: string;
  color: string;
  buildTicks: number;
  trafficBoost: number;
  trustBonus: number;
  scoreMultiplier: number;
  techDebt: number;
  bugRatePerTick: number;
}

export interface DemandCardState {
  featureId: string;
  arrivedAtTick: number;
}

export interface BuildSlotState {
  featureId: string;
  ticksLeft: number;
  totalTicks: number;
}

export interface BugTicketState {
  id: number;
  featureId: string;
  ticksLeft: number;
  totalTicks: number;
}

export interface ProductBoardState {
  demands: DemandCardState[];
  buildSlots: Array<BuildSlotState | null>;
  shipped: string[];
  bugs: BugTicketState[];
  techDebt: number;
  scoreMultiplier: number;
  trafficBoost: number;
  bugAccumulator: number;
}
