import { describe, expect, it } from "vitest";
import { SimulationEngine } from "@/simulation/engine";
import { DEFAULT_SHIFT_CONFIG } from "@/types";
import { buildShiftConfig, createInitialMeta } from "@/meta/metaEngine";

function measure(engine: SimulationEngine) {
  let peakHeat = 0;
  engine.events.on("PACKET_FAILED", () => undefined);
  let guard = 0;
  while (engine.state.phase === "running" && guard++ < 6000) {
    engine.tick();
    peakHeat = Math.max(peakHeat, engine.state.server.heat);
  }
  return {
    phase: engine.state.phase,
    defeatReason: engine.state.defeatReason,
    defeatTick: engine.state.tick,
    peakHeat,
  };
}

describe("shift config (base-derived loadout)", () => {
  it("preplaces owned buildings at round start", () => {
    const engine = new SimulationEngine(42, {
      ...DEFAULT_SHIFT_CONFIG,
      preplaced: ["cache", "loadBalancer"],
    });
    expect(engine.state.nodes.map((n) => n.kind)).toEqual([
      "server",
      "cache",
      "loadBalancer",
    ]);
    // placement limit already reached — command is a no-op
    engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    expect(engine.state.nodes.filter((n) => n.kind === "cache")).toHaveLength(1);

    const bare = new SimulationEngine(42);
    expect(bare.state.nodes.map((n) => n.kind)).toEqual(["server"]);
  });

  it("level multipliers raise throughput and lower heat", () => {
    const base = new SimulationEngine(42, {
      ...DEFAULT_SHIFT_CONFIG,
      preplaced: ["loadBalancer"],
    });
    const boosted = new SimulationEngine(42, {
      preplaced: ["loadBalancer"],
      serverCapacityMul: 1.3,
      serverMaxHeatMul: 1.05,
      cacheCapacityMul: 1,
      lbCapacityMul: 1.1,
    });
    for (let i = 0; i < 1200; i++) {
      base.tick();
      boosted.tick();
    }
    expect(boosted.state.resources.usersServed).toBeGreaterThan(
      base.state.resources.usersServed,
    );
    expect(boosted.state.server.heat).toBeLessThan(base.state.server.heat);
  });

  it("cacheCapacityMul increases absorptions", () => {
    const plain = new SimulationEngine(7, {
      ...DEFAULT_SHIFT_CONFIG,
      preplaced: ["cache"],
    });
    const boosted = new SimulationEngine(7, {
      ...DEFAULT_SHIFT_CONFIG,
      preplaced: ["cache"],
      cacheCapacityMul: 1.6,
    });
    let plainAbsorbed = 0;
    let boostedAbsorbed = 0;
    plain.events.on("PACKET_ABSORBED", () => plainAbsorbed++);
    boosted.events.on("PACKET_ABSORBED", () => boostedAbsorbed++);
    for (let i = 0; i < 1800; i++) {
      plain.tick();
      boosted.tick();
    }
    expect(boostedAbsorbed).toBeGreaterThan(plainAbsorbed);
  });

  it("serverMaxHeatMul delays the crash", () => {
    const base = measure(new SimulationEngine(42));
    const tough = measure(
      new SimulationEngine(42, { ...DEFAULT_SHIFT_CONFIG, serverMaxHeatMul: 1.5 }),
    );
    expect(base.phase).toBe("defeat");
    expect(base.defeatReason).toBe("crash");
    expect(tough.phase).toBe("defeat");
    expect(tough.defeatTick).toBeGreaterThan(base.defeatTick);
  });

  it("fully-provisioned base config serves traffic end to end", () => {
    const config = buildShiftConfig(createInitialMeta(1_000_000));
    expect(config).not.toBeNull();
    const engine = new SimulationEngine(42, config!);
    let guard = 0;
    while (engine.state.phase === "running" && guard++ < 6000) {
      engine.tick();
    }
    expect(engine.state.phase).toBe("victory");
    expect(engine.state.resources.usersServed).toBeGreaterThan(0);
  });
});
