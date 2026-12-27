export type PreplacedNodeKind = "cache" | "loadBalancer";

export interface ShiftConfig {
  preplaced: PreplacedNodeKind[];
  serverCapacityMul: number;
  serverMaxHeatMul: number;
  cacheCapacityMul: number;
  lbCapacityMul: number;
}

export const DEFAULT_SHIFT_CONFIG: ShiftConfig = {
  preplaced: [],
  serverCapacityMul: 1,
  serverMaxHeatMul: 1,
  cacheCapacityMul: 1,
  lbCapacityMul: 1,
};
