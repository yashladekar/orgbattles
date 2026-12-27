import type { NodeInstanceState } from "./nodes";
import type { ProductBoardState } from "./product";
import type { WorldState } from "./world";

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
  product: ProductBoardState;
  world: WorldState;
  pipe: PipeState;
  defeatReason: "crash" | "trust" | null;
}
