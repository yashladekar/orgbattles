import { describe, expect, it } from "vitest";
import { WORLD_SPEC } from "@/registries/world";
import { seedEngine, runTicks, runUntilEnd } from "./helpers";

describe("scoring system", () => {
  it("wins when the spike is survived with mitigation", () => {
    const engine = seedEngine(3);
    engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    let victoryScore: number | null = null;
    engine.events.on("GAME_VICTORY", (e) => {
      victoryScore = e.score;
    });
    runUntilEnd(engine);
    expect(engine.state.phase).toBe("victory");
    expect(victoryScore).not.toBeNull();
    expect(engine.state.resources.score).toBe(victoryScore);
  });

  it("defeats on crash before the spike ends", () => {
    const engine = seedEngine(5);
    runUntilEnd(engine);
    expect(engine.state.phase).toBe("defeat");
    expect(engine.state.defeatReason).toBe("crash");
    expect(engine.state.resources.score).toBe(0);
  });

  it("shipping a feature multiplies the final score", () => {
    const engine = seedEngine(9);
    engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    runTicks(engine, 240);
    engine.tick(); // demand arrives at 8s
    expect(
      engine.state.product.demands.some((d) => d.featureId === "dark-mode"),
    ).toBe(true);
    engine.applyCommand({ type: "START_BUILD", featureId: "dark-mode" });
    runTicks(engine, 180);
    engine.applyCommand({ type: "SHIP_FEATURE" });
    expect(engine.state.product.shipped).toContain("dark-mode");
    expect(engine.state.product.scoreMultiplier).toBeCloseTo(1.2);
    runUntilEnd(engine);
    expect(engine.state.phase).toBe("victory");
    const worldMult =
      (1 + engine.state.world.contractScoreBonus) *
      WORLD_SPEC.rankBonuses[engine.state.world.rank - 1];
    expect(
      Math.abs(
        engine.state.resources.score -
          engine.state.resources.usersServed *
            engine.state.product.scoreMultiplier *
            worldMult,
      ),
    ).toBeLessThan(1e-9);
  });

  it("shipping boosts incoming traffic", () => {
    const shipped = seedEngine(13);
    const control = seedEngine(13);
    for (const e of [shipped, control]) {
      e.applyCommand({ type: "PLACE_NODE", kind: "cache" });
      e.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    }
    for (const e of [shipped, control]) {
      runTicks(e, 240);
      e.tick();
      e.applyCommand({ type: "START_BUILD", featureId: "dark-mode" });
      runTicks(e, 180);
    }
    shipped.applyCommand({ type: "SHIP_FEATURE" });
    let shippedSpawns = 0;
    let controlSpawns = 0;
    shipped.events.on("PACKET_SPAWNED", () => shippedSpawns++);
    control.events.on("PACKET_SPAWNED", () => controlSpawns++);
    runTicks(shipped, 300);
    runTicks(control, 300);
    expect(shippedSpawns).toBeGreaterThan(controlSpawns);
  });

  it("defeats when trust hits zero", () => {
    const engine = seedEngine();
    let defeatReason: string | null = null;
    engine.events.on("GAME_DEFEAT", (e) => {
      defeatReason = e.reason;
    });
    engine.state.resources.trust = 0;
    runTicks(engine, 1);
    expect(engine.state.phase).toBe("defeat");
    expect(engine.state.defeatReason).toBe("trust");
    expect(defeatReason).toBe("trust");
  });

  it("restart resets to a fresh running state", () => {
    const engine = seedEngine();
    runUntilEnd(engine);
    expect(engine.state.phase).toBe("defeat");
    engine.applyCommand({ type: "RESTART", seed: 42 });
    expect(engine.state.phase).toBe("running");
    expect(engine.state.tick).toBe(0);
    expect(engine.state.resources.usersServed).toBe(0);
    expect(engine.state.server.heat).toBe(0);
    expect(engine.state.product.shipped).toHaveLength(0);
    expect(engine.state.product.demands).toHaveLength(0);
  });
});
