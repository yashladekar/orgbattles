import type {
  CacheNodeSpec,
  LoadBalancerNodeSpec,
  NodeSpec,
  ServerNodeSpec,
  ShiftConfig,
  SimulationState,
} from "@/types";
import type { TrafficSpikeSpec } from "@/registries/events";
import type { EventBus } from "./events";
import type { RNG } from "./rng";

export interface TickCounters {
  servedThisTick: number;
  absorbedThisTick: number;
  failedThisTick: number;
  overloadedThisTick: number;
}

export interface TickContext {
  state: SimulationState;
  rng: RNG;
  events: EventBus;
  spec: TrafficSpikeSpec;
  nodeSpecs: Record<string, NodeSpec>;
  tps: number;
  counters: TickCounters;
  config: ShiftConfig;
}

export function getServerSpec(ctx: TickContext): ServerNodeSpec {
  return ctx.nodeSpecs.server as ServerNodeSpec;
}

export function getCacheSpec(ctx: TickContext): CacheNodeSpec {
  return ctx.nodeSpecs.cache as CacheNodeSpec;
}

export function getLoadBalancerSpec(ctx: TickContext): LoadBalancerNodeSpec {
  return ctx.nodeSpecs.loadBalancer as LoadBalancerNodeSpec;
}

export function hasPlacedNode(ctx: TickContext, kind: "cache" | "loadBalancer"): boolean {
  return ctx.state.nodes.some((n) => n.kind === kind);
}

export function getCapacity(ctx: TickContext): number {
  const serverSpec = getServerSpec(ctx);
  const base = serverSpec.capacityPerTick * ctx.config.serverCapacityMul;
  if (hasPlacedNode(ctx, "loadBalancer")) {
    return (
      base *
      getLoadBalancerSpec(ctx).capacityMultiplier *
      ctx.config.lbCapacityMul
    );
  }
  return base;
}
