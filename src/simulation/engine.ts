import { NODE_SPECS } from "@/registries/nodes";
import { TRAFFIC_SPIKE_SPEC } from "@/registries/events";
import { FEATURE_DEFS, PRODUCT_SPEC } from "@/registries/features";
import { CONTRACTS, RIVAL_CLANS, WORLD_SPEC } from "@/registries/world";
import { TICKS_PER_SEC } from "./constants";
import type {
  NodeInstanceState,
  ShiftConfig,
  SimulationState,
  UserCommand,
} from "@/types";
import { DEFAULT_SHIFT_CONFIG } from "@/types";
import { EventBus } from "./events";
import { mulberry32, type RNG } from "./rng";
import type { TickContext, TickCounters } from "./context";
import { trafficSystem } from "./systems/traffic";
import { throughputSystem } from "./systems/throughput";
import { heatSystem } from "./systems/heat";
import { productSystem } from "./systems/product";
import { worldSystem } from "./systems/world";
import { scoringSystem } from "./systems/scoring";

export class SimulationEngine {
  state: SimulationState;
  readonly events = new EventBus();
  private rng: RNG;
  private config: ShiftConfig;

  constructor(seed: number, config: ShiftConfig = DEFAULT_SHIFT_CONFIG) {
    this.rng = mulberry32(seed);
    this.config = config;
    this.state = SimulationEngine.createInitialState(seed, config);
  }

  static createInitialState(
    seed: number,
    config: ShiftConfig = DEFAULT_SHIFT_CONFIG,
  ): SimulationState {
    const lastPhase = TRAFFIC_SPIKE_SPEC.phases[TRAFFIC_SPIKE_SPEC.phases.length - 1];
    const nodes: NodeInstanceState[] = [
      { id: 0, kind: "server", segmentId: null },
    ];
    let nextId = 1;
    for (const kind of config.preplaced) {
      nodes.push({ id: nextId++, kind, segmentId: "main" });
    }
    return {
      tick: 0,
      totalTicks: lastPhase.untilSec * TICKS_PER_SEC,
      phase: "running",
      seed,
      nextId,
      cacheAccumulator: 0,
      packets: [],
      nodes,
      server: {
        heat: 0,
        onFire: false,
        fireTicksLeft: 0,
        crashed: false,
        warned: false,
        capacityTokens: 0,
      },
      wave: {
        phaseIndex: 0,
        prevPhaseIndex: 0,
        intensity: TRAFFIC_SPIKE_SPEC.phases[0].intensity,
        surgeStarted: false,
        spawnAccumulator: 0,
      },
      resources: {
        usersServed: 0,
        trust: TRAFFIC_SPIKE_SPEC.trustStart,
        score: 0,
      },
      product: {
        demands: [],
        buildSlots: Array.from({ length: PRODUCT_SPEC.buildSlots }, () => null),
        shipped: [],
        bugs: [],
        techDebt: 0,
        scoreMultiplier: 1,
        trafficBoost: 0,
        bugAccumulator: 0,
      },
      world: {
        cash: WORLD_SPEC.startCash,
        rivals: RIVAL_CLANS.map((rival) => ({
          id: rival.id,
          users: 0,
          accumulator: 0,
          momentumTicksLeft: 0,
          momentumStarted: false,
        })),
        campaign: null,
        offers: [],
        activeContract: null,
        contractScoreBonus: 0,
        completedContracts: [],
        rank: 1,
      },
      pipe: {
        id: "main",
        serverPos: TRAFFIC_SPIKE_SPEC.serverPos,
      },
      defeatReason: null,
    };
  }

  tick(): void {
    if (this.state.phase !== "running") {
      return;
    }

    const ctx: TickContext = {
      state: this.state,
      rng: this.rng,
      events: this.events,
      spec: TRAFFIC_SPIKE_SPEC,
      nodeSpecs: NODE_SPECS,
      tps: TICKS_PER_SEC,
      counters: this.freshCounters(),
      config: this.config,
    };

    trafficSystem(ctx);
    throughputSystem(ctx);
    heatSystem(ctx);
    productSystem(ctx);
    worldSystem(ctx);
    scoringSystem(ctx);

    this.state.tick++;
  }

  applyCommand(command: UserCommand): void {
    switch (command.type) {
      case "PLACE_NODE": {
        if (this.state.phase !== "running") return;
        const spec = NODE_SPECS[command.kind];
        const placed = this.state.nodes.filter((n) => n.kind === command.kind).length;
        if (placed >= spec.maxOnBoard) return;
        const node: NodeInstanceState = {
          id: this.state.nextId++,
          kind: command.kind,
          segmentId: this.state.pipe.id,
        };
        this.state.nodes.push(node);
        return;
      }
      case "REMOVE_NODE": {
        if (this.state.phase !== "running") return;
        this.state.nodes = this.state.nodes.filter((n) => n.id !== command.nodeId);
        return;
      }
      case "START_BUILD": {
        if (this.state.phase !== "running") return;
        const product = this.state.product;
        const def = FEATURE_DEFS[command.featureId];
        if (!def) return;
        const slotIndex = product.buildSlots.findIndex((s) => s === null);
        if (slotIndex === -1) return;
        const demandIndex = product.demands.findIndex(
          (d) => d.featureId === command.featureId,
        );
        if (demandIndex === -1) return;
        product.demands.splice(demandIndex, 1);
        product.buildSlots[slotIndex] = {
          featureId: command.featureId,
          ticksLeft: def.buildTicks,
          totalTicks: def.buildTicks,
        };
        this.events.emit({ type: "FEATURE_BUILD_STARTED", featureId: command.featureId });
        return;
      }
      case "SHIP_FEATURE": {
        if (this.state.phase !== "running") return;
        const product = this.state.product;
        const slotIndex = product.buildSlots.findIndex(
          (s) => s !== null && s.ticksLeft <= 0,
        );
        if (slotIndex === -1) return;
        const slot = product.buildSlots[slotIndex]!;
        const def = FEATURE_DEFS[slot.featureId];
        if (!def) return;
        product.buildSlots[slotIndex] = null;
        product.shipped.push(slot.featureId);
        product.techDebt += def.techDebt;
        product.scoreMultiplier *= def.scoreMultiplier;
        product.trafficBoost += def.trafficBoost;
        this.state.resources.trust = Math.min(
          TRAFFIC_SPIKE_SPEC.trustStart,
          this.state.resources.trust + def.trustBonus,
        );
        this.events.emit({ type: "FEATURE_SHIPPED", featureId: slot.featureId });
        this.events.emit({ type: "TRUST_CHANGED", trust: this.state.resources.trust });
        return;
      }
      case "FIX_BUG": {
        if (this.state.phase !== "running") return;
        const product = this.state.product;
        const before = product.bugs.length;
        product.bugs = product.bugs.filter((b) => b.id !== command.bugId);
        if (product.bugs.length !== before) {
          this.events.emit({ type: "BUG_FIXED", bugId: command.bugId });
        }
        return;
      }
      case "LAUNCH_CAMPAIGN": {
        if (this.state.phase !== "running") return;
        const world = this.state.world;
        if (world.campaign) return;
        if (world.cash < WORLD_SPEC.campaignCost) return;
        world.cash -= WORLD_SPEC.campaignCost;
        const durationTicks = WORLD_SPEC.campaignDurationSec * TICKS_PER_SEC;
        world.campaign = { ticksLeft: durationTicks, totalTicks: durationTicks };
        this.events.emit({ type: "CAMPAIGN_STARTED" });
        return;
      }
      case "ACCEPT_CONTRACT": {
        if (this.state.phase !== "running") return;
        const world = this.state.world;
        if (world.activeContract) return;
        const index = world.offers.findIndex((o) => o.id === command.contractId);
        if (index === -1) return;
        const spec = CONTRACTS.find((c) => c.id === command.contractId);
        if (!spec) return;
        world.offers.splice(index, 1);
        const durationTicks = spec.durationSec * TICKS_PER_SEC;
        world.activeContract = {
          id: spec.id,
          ticksLeft: durationTicks,
          totalTicks: durationTicks,
          targetUsers: spec.targetUsers,
          startUsers: this.state.resources.usersServed,
        };
        this.events.emit({ type: "CONTRACT_ACCEPTED", contractId: spec.id });
        return;
      }
      case "RESTART": {
        const seed = command.seed ?? (Date.now() & 0xffffffff);
        this.rng = mulberry32(seed);
        this.state = SimulationEngine.createInitialState(seed, this.config);
        return;
      }
    }
  }

  snapshot(): SimulationState {
    const s = this.state;
    return {
      ...s,
      packets: s.packets.map((p) => ({ ...p })),
      nodes: s.nodes.map((n) => ({ ...n })),
      server: { ...s.server },
      wave: { ...s.wave },
      resources: { ...s.resources },
      product: {
        demands: s.product.demands.map((d) => ({ ...d })),
        buildSlots: s.product.buildSlots.map((slot) => (slot ? { ...slot } : null)),
        shipped: [...s.product.shipped],
        bugs: s.product.bugs.map((b) => ({ ...b })),
        techDebt: s.product.techDebt,
        scoreMultiplier: s.product.scoreMultiplier,
        trafficBoost: s.product.trafficBoost,
        bugAccumulator: s.product.bugAccumulator,
      },
      world: {
        cash: s.world.cash,
        rivals: s.world.rivals.map((r) => ({ ...r })),
        campaign: s.world.campaign ? { ...s.world.campaign } : null,
        offers: s.world.offers.map((o) => ({ ...o })),
        activeContract: s.world.activeContract ? { ...s.world.activeContract } : null,
        contractScoreBonus: s.world.contractScoreBonus,
        completedContracts: [...s.world.completedContracts],
        rank: s.world.rank,
      },
      pipe: { ...s.pipe },
    };
  }

  private freshCounters(): TickCounters {
    return {
      servedThisTick: 0,
      absorbedThisTick: 0,
      failedThisTick: 0,
      overloadedThisTick: 0,
    };
  }
}
