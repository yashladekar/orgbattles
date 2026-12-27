import { describe, expect, it } from "vitest";
import { seedEngine, runTicks, runUntilEnd } from "./helpers";

describe("heat system", () => {
  it("stays cool during steady traffic", () => {
    const engine = seedEngine();
    runTicks(engine, 400); // within the first steady phase (450 ticks)
    expect(engine.state.server.heat).toBeLessThan(12);
    expect(engine.state.server.onFire).toBe(false);
  });

  it("heats up under sustained overload", () => {
    const engine = seedEngine();
    runTicks(engine, 900); // well into the surge
    expect(engine.state.server.heat).toBeGreaterThan(30);
  });

  it("emits a warning before the fire threshold", () => {
    const engine = seedEngine();
    const order: string[] = [];
    engine.events.on("SERVER_WARNING", () => order.push("warning"));
    engine.events.on("SERVER_ON_FIRE", () => order.push("fire"));
    runUntilEnd(engine);
    expect(order[0]).toBe("warning");
    expect(order).toContain("fire");
    expect(engine.state.server.warned).toBe(true);
  });

  it("catches fire and crashes without mitigation", () => {
    const engine = seedEngine();
    const events: string[] = [];
    engine.events.on("SERVER_ON_FIRE", () => events.push("fire"));
    engine.events.on("SERVER_CRASHED", () => events.push("crash"));
    runUntilEnd(engine);
    expect(events).toContain("fire");
    expect(events).toContain("crash");
    expect(engine.state.phase).toBe("defeat");
    expect(engine.state.defeatReason).toBe("crash");
    expect(engine.state.server.crashed).toBe(true);
  });

  it("cache placement keeps heat lower than doing nothing", () => {
    const bare = seedEngine(7);
    const cached = seedEngine(7);
    cached.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    runTicks(bare, 800);
    runTicks(cached, 800);
    expect(cached.state.server.heat).toBeLessThan(bare.state.server.heat * 0.6);
    expect(cached.state.phase).toBe("running");
  });
});
