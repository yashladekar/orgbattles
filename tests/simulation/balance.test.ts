import { describe, expect, it } from "vitest";
import { SimulationEngine } from "@/simulation/engine";
import { TICKS_PER_SEC } from "@/simulation/constants";
import { seedEngine } from "./helpers";

interface Outcome {
  phase: string;
  defeatReason: string | null;
  defeatTick: number | null;
  peakHeat: number;
  trust: number;
  fails: number;
}

function measure(engine: SimulationEngine): Outcome {
  let peakHeat = 0;
  let fails = 0;
  engine.events.on("PACKET_FAILED", () => fails++);
  let guard = 0;
  while (engine.state.phase === "running" && guard++ < 6000) {
    engine.tick();
    peakHeat = Math.max(peakHeat, engine.state.server.heat);
  }
  return {
    phase: engine.state.phase,
    defeatReason: engine.state.defeatReason,
    defeatTick: engine.state.phase === "defeat" ? engine.state.tick : null,
    peakHeat,
    trust: engine.state.resources.trust,
    fails,
  };
}

const SURGE_START = 20 * TICKS_PER_SEC;
const SURGE_END = 42 * TICKS_PER_SEC;

describe("surge balance targets", () => {
  it("no mitigation crashes during the surge", () => {
    const out = measure(seedEngine(42));
    expect(out.phase).toBe("defeat");
    expect(out.defeatReason).toBe("crash");
    expect(out.defeatTick).not.toBeNull();
    expect(out.defeatTick!).toBeGreaterThan(SURGE_START);
    expect(out.defeatTick!).toBeLessThan(SURGE_END);
  });

  it("load balancer alone survives with a tense heat curve", () => {
    const engine = seedEngine(42);
    engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    const out = measure(engine);
    expect(out.phase).toBe("victory");
    expect(out.peakHeat).toBeGreaterThan(70);
    expect(out.peakHeat).toBeLessThan(98);
    expect(out.trust).toBeGreaterThan(80);
  });

  it("cache alone survives with a tense heat curve", () => {
    const engine = seedEngine(42);
    engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    const out = measure(engine);
    expect(out.phase).toBe("victory");
    expect(out.peakHeat).toBeGreaterThan(60);
    expect(out.peakHeat).toBeLessThan(98);
    expect(out.trust).toBeGreaterThan(70);
  });

  it("both nodes keep the system comfortable", () => {
    const engine = seedEngine(42);
    engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    const out = measure(engine);
    expect(out.phase).toBe("victory");
    expect(out.peakHeat).toBeLessThan(30);
    expect(out.trust).toBeGreaterThanOrEqual(98);
  });
});
