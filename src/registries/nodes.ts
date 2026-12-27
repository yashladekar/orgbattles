import type { NodeKind, NodeSpec } from "@/types";

export const NODE_SPECS: Record<NodeKind, NodeSpec> = {
  server: {
    kind: "server",
    name: "Server",
    description: "Processes every user request. Gets hot when overloaded.",
    color: "#5b8dd6",
    maxOnBoard: 0,
    capacityPerTick: 1.0,
    tokenBankTicks: 2,
    queueCapacity: 2,
    maxHeat: 100,
    warningHeatRatio: 0.7,
    heatPerPacket: 0.04,
    heatPerOverload: 0.18,
    decayPerTick: 0.06,
    fireDurationTicks: 60,
  },
  cache: {
    kind: "cache",
    name: "Cache",
    description: "Answers repeat requests instantly so the Server stays cool.",
    color: "#7ac74f",
    maxOnBoard: 1,
    capacityPerTick: 0.65,
  },
  loadBalancer: {
    kind: "loadBalancer",
    name: "Load Balancer",
    description: "Spreads requests across lanes — doubles what the Server can handle.",
    color: "#f4a259",
    maxOnBoard: 1,
    capacityMultiplier: 2,
  },
};
