import type { NodeInstanceState } from "./nodes";

export type GamePhase = "running" | "victory" | "defeat";
export type PacketKind = "new" | "repeat";
export type PacketStatus = "traveling" | "processing" | "served" | "failed" | "absorbed";

export interface PacketState {
  id: number;
  kind: PacketKind;
  progress: number;
  speedPerTick: number;
  status: PacketStatus;
  processTicksLeft: number;
}

export interface ServerState {
  heat: number;
  onFire: boolean;
  fireTicksLeft: number;
  crashed: boolean;
  warned: boolean;
  capacityTokens: number;
}

export interface WaveState {
  phaseIndex: number;
  prevPhaseIndex: number;
  intensity: number;
  surgeStarted: boolean;
  spawnAccumulator: number;
}

export interface ResourcesState {
  usersServed: number;
  trust: number;
  score: number;
  featureShipped: boolean;
  trafficBoostActive: boolean;
  demandOpen: boolean;
  demandDeadlineTick: number | null;
}

export interface PipeState {
  id: string;
  serverPos: number;
}

export interface SimulationState {
  tick: number;
  totalTicks: number;
  phase: GamePhase;
  seed: number;
  nextId: number;
  cacheAccumulator: number;
  packets: PacketState[];
  nodes: NodeInstanceState[];
  server: ServerState;
  wave: WaveState;
  resources: ResourcesState;
  pipe: PipeState;
  defeatReason: "crash" | "trust" | null;
}
