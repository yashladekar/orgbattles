export type NodeKind = "server" | "cache" | "loadBalancer";
export type PlaceableNodeKind = "cache" | "loadBalancer";

export interface BaseNodeSpec {
  kind: NodeKind;
  name: string;
  description: string;
  color: string;
  maxOnBoard: number;
}

export interface ServerNodeSpec extends BaseNodeSpec {
  kind: "server";
  capacityPerTick: number;
  tokenBankTicks: number;
  queueCapacity: number;
  maxHeat: number;
  warningHeatRatio: number;
  heatPerPacket: number;
  heatPerOverload: number;
  decayPerTick: number;
  fireDurationTicks: number;
}

export interface CacheNodeSpec extends BaseNodeSpec {
  kind: "cache";
  capacityPerTick: number;
}

export interface LoadBalancerNodeSpec extends BaseNodeSpec {
  kind: "loadBalancer";
  capacityMultiplier: number;
}

export type NodeSpec = ServerNodeSpec | CacheNodeSpec | LoadBalancerNodeSpec;

export interface NodeInstanceState {
  id: number;
  kind: NodeKind;
  segmentId: string | null;
}
