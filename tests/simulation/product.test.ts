import { describe, expect, it } from "vitest";
import type { SimulationEngine } from "@/simulation/engine";
import { FEATURE_DEFS, PRODUCT_SPEC } from "@/registries/features";
import { seedEngine, runTicks } from "./helpers";

const DEMAND_1_TICK = PRODUCT_SPEC.demandSchedule[0].atSec * 30; // 240
const DEMAND_2_TICK = PRODUCT_SPEC.demandSchedule[1].atSec * 30; // 750

function arriveFirstDemand(engine: SimulationEngine): void {
  runTicks(engine, DEMAND_1_TICK);
  engine.tick(); // demand arrives at state.tick === 240
}

function buildToReady(engine: SimulationEngine, featureId = "dark-mode"): void {
  engine.applyCommand({ type: "START_BUILD", featureId });
  runTicks(engine, FEATURE_DEFS[featureId].buildTicks);
}

function seedWithNodes(seed: number): SimulationEngine {
  const engine = seedEngine(seed);
  engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
  engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
  return engine;
}

describe("product board", () => {
  it("demand cards arrive on schedule", () => {
    const engine = seedEngine();
    runTicks(engine, DEMAND_1_TICK);
    expect(engine.state.product.demands).toHaveLength(0);
    engine.tick();
    expect(engine.state.product.demands.map((d) => d.featureId)).toEqual(["dark-mode"]);
  });

  it("start build moves the demand into the build slot", () => {
    const engine = seedEngine();
    arriveFirstDemand(engine);
    let started: string | null = null;
    engine.events.on("FEATURE_BUILD_STARTED", (e) => {
      started = e.featureId;
    });
    engine.applyCommand({ type: "START_BUILD", featureId: "dark-mode" });
    expect(engine.state.product.demands).toHaveLength(0);
    const slot = engine.state.product.buildSlots[0];
    expect(slot).not.toBeNull();
    expect(slot!.featureId).toBe("dark-mode");
    expect(slot!.ticksLeft).toBe(FEATURE_DEFS["dark-mode"].buildTicks);
    expect(started).toBe("dark-mode");
  });

  it("build completes after buildTicks", () => {
    const engine = seedEngine();
    arriveFirstDemand(engine);
    engine.applyCommand({ type: "START_BUILD", featureId: "dark-mode" });
    let completed: string | null = null;
    engine.events.on("FEATURE_BUILD_COMPLETED", (e) => {
      completed = e.featureId;
    });
    const buildTicks = FEATURE_DEFS["dark-mode"].buildTicks;
    runTicks(engine, buildTicks - 1);
    expect(engine.state.product.buildSlots[0]!.ticksLeft).toBe(1);
    expect(completed).toBeNull();
    runTicks(engine, 1);
    expect(engine.state.product.buildSlots[0]!.ticksLeft).toBe(0);
    expect(completed).toBe("dark-mode");
  });

  it("start build is rejected without demand or when the slot is busy", () => {
    const engine = seedEngine();
    engine.applyCommand({ type: "START_BUILD", featureId: "dark-mode" });
    expect(engine.state.product.buildSlots[0]).toBeNull();

    arriveFirstDemand(engine);
    engine.applyCommand({ type: "START_BUILD", featureId: "dark-mode" });
    expect(engine.state.product.buildSlots[0]!.featureId).toBe("dark-mode");

    runTicks(engine, DEMAND_2_TICK - engine.state.tick);
    engine.tick(); // second demand arrives
    expect(
      engine.state.product.demands.some((d) => d.featureId === "search"),
    ).toBe(true);
    engine.applyCommand({ type: "START_BUILD", featureId: "search" });
    expect(engine.state.product.buildSlots[0]!.featureId).toBe("dark-mode");
    expect(
      engine.state.product.demands.some((d) => d.featureId === "search"),
    ).toBe(true);
  });

  it("ship applies feature effects and is rejected before completion", () => {
    const engine = seedEngine();
    arriveFirstDemand(engine);
    engine.applyCommand({ type: "START_BUILD", featureId: "dark-mode" });
    runTicks(engine, 10);
    engine.applyCommand({ type: "SHIP_FEATURE" });
    expect(engine.state.product.shipped).toHaveLength(0);

    runTicks(engine, FEATURE_DEFS["dark-mode"].buildTicks - 10);
    engine.state.resources.trust = 80;
    let shippedId: string | null = null;
    engine.events.on("FEATURE_SHIPPED", (e) => {
      shippedId = e.featureId;
    });
    engine.applyCommand({ type: "SHIP_FEATURE" });

    const product = engine.state.product;
    expect(product.shipped).toEqual(["dark-mode"]);
    expect(product.buildSlots[0]).toBeNull();
    expect(product.techDebt).toBe(1);
    expect(product.scoreMultiplier).toBeCloseTo(1.2);
    expect(product.trafficBoost).toBeCloseTo(0.25);
    expect(engine.state.resources.trust).toBeCloseTo(86);
    expect(shippedId).toBe("dark-mode");
  });

  it("bugs spawn deterministically after shipping and can be fixed", () => {
    const engine = seedWithNodes(21);
    arriveFirstDemand(engine);
    buildToReady(engine);
    engine.applyCommand({ type: "SHIP_FEATURE" });

    runTicks(engine, 700);
    expect(engine.state.product.bugs.length).toBeGreaterThanOrEqual(1);
    const firstBugId = engine.state.product.bugs[0].id;

    const twin = seedWithNodes(21);
    arriveFirstDemand(twin);
    buildToReady(twin);
    twin.applyCommand({ type: "SHIP_FEATURE" });
    runTicks(twin, 700);
    expect(twin.state.product.bugs[0].id).toBe(firstBugId);

    let fixed: number | null = null;
    engine.events.on("BUG_FIXED", (e) => {
      fixed = e.bugId;
    });
    engine.applyCommand({ type: "FIX_BUG", bugId: firstBugId });
    expect(engine.state.product.bugs.some((b) => b.id === firstBugId)).toBe(false);
    expect(fixed).toBe(firstBugId);
  });

  it("unfixed bugs escape past their SLA and cost trust", () => {
    const engine = seedWithNodes(33);
    arriveFirstDemand(engine);
    buildToReady(engine);
    engine.applyCommand({ type: "SHIP_FEATURE" });

    let guard = 0;
    while (engine.state.product.bugs.length === 0 && guard++ < 2000) {
      engine.tick();
    }
    expect(engine.state.product.bugs).toHaveLength(1);

    let escaped = 0;
    let trustAtEscape = -1;
    engine.events.on("BUG_ESCAPED", () => {
      escaped++;
      trustAtEscape = engine.state.resources.trust;
    });

    const bug = engine.state.product.bugs[0];
    while (engine.state.product.bugs.length > 0 && bug.ticksLeft > 1) {
      engine.tick();
    }
    const trustBefore = engine.state.resources.trust;
    engine.tick(); // SLA runs out on this tick

    expect(escaped).toBe(1);
    expect(engine.state.product.bugs).toHaveLength(0);
    expect(trustAtEscape).toBeCloseTo(
      Math.max(0, trustBefore - PRODUCT_SPEC.bugTrustPenalty),
    );
  });

  it("tech debt raises the bug spawn rate", () => {
    const low = seedWithNodes(4);
    const high = seedWithNodes(4);
    for (const e of [low, high]) {
      arriveFirstDemand(e);
      buildToReady(e);
      e.applyCommand({ type: "SHIP_FEATURE" });
    }
    high.state.product.techDebt = 5;
    runTicks(low, 100);
    runTicks(high, 100);
    expect(high.state.product.bugAccumulator).toBeGreaterThan(
      low.state.product.bugAccumulator * 2,
    );
  });
});
