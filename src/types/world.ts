export interface RivalMomentumSpec {
  atSec: number;
  durationSec: number;
  mult: number;
}

export interface RivalClanSpec {
  id: string;
  name: string;
  color: string;
  baseRatePerTick: number;
  momentum?: RivalMomentumSpec;
}

export interface RivalClanState {
  id: string;
  users: number;
  accumulator: number;
  momentumTicksLeft: number;
  momentumStarted: boolean;
}

export interface CampaignState {
  ticksLeft: number;
  totalTicks: number;
}

export interface ContractOfferState {
  id: string;
  offeredAtTick: number;
  expiresAtTick: number;
}

export interface ActiveContractState {
  id: string;
  ticksLeft: number;
  totalTicks: number;
  targetUsers: number;
  startUsers: number;
}

export interface WorldState {
  cash: number;
  rivals: RivalClanState[];
  campaign: CampaignState | null;
  offers: ContractOfferState[];
  activeContract: ActiveContractState | null;
  contractScoreBonus: number;
  completedContracts: string[];
  rank: number;
}

export interface ContractSpec {
  id: string;
  name: string;
  text: string;
  color: string;
  offeredAtSec: number;
  offerWindowSec: number;
  durationSec: number;
  targetUsers: number;
  payoutCash: number;
  scoreBonus: number;
}
