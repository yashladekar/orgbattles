import { describe, expect, it } from "vitest";
import { seedEngine, runTicks } from "./helpers";

describe("throughput system", () => {
  it("serves packets and counts them", () => {
    const engine = seedEngine();
    let servedEvents = 0;
    engine.events.on("PACKET_SERVED", () => servedEvents++);
    runTicks(engine, 300);
    expect(engine.state.resources.usersServed).toBeGreaterThan(0);
    expect(engine.state.resources.usersServed).toBe(servedEvents);
  });

  it("cache absorbs repeat packets", () => {
    const engine = seedEngine();
    engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    let absorbed = 0;
    engine.events.on("PACKET_ABSORBED", () => absorbed++);
    runTicks(engine, 800);
    expect(absorbed).toBeGreaterThan(0);
    expect(engine.state.resources.usersServed).toBeGreaterThanOrEqual(absorbed);
  });

  it("load balancer raises capacity and avoids most failed packets", () => {
    const plain = seedEngine(11);
    const balanced = seedEngine(11);
    balanced.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    let balancedFails = 0;
    let plainFails = 0;
    balanced.events.on("PACKET_FAILED", () => balancedFails++);
    plain.events.on("PACKET_FAILED", () => plainFails++);
    runTicks(plain, 800);
    runTicks(balanced, 800);
    expect(balanced.state.resources.usersServed).toBeGreaterThan(
      plain.state.resources.usersServed * 1.25,
    );
    expect(balancedFails).toBeLessThan(plainFails);
    expect(balanced.state.resources.trust).toBeGreaterThan(plain.state.resources.trust);
  });

  it("overflow past capacity drains trust", () => {
    const engine = seedEngine();
    const trustBefore = engine.state.resources.trust;
    runTicks(engine, 700);
    expect(engine.state.resources.trust).toBeLessThan(trustBefore);
  });

  it("removes a placed node on command", () => {
    const engine = seedEngine();
    engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
    const placed = engine.state.nodes.find((n) => n.kind === "cache");
    expect(placed).toBeDefined();
    engine.applyCommand({ type: "REMOVE_NODE", nodeId: placed!.id });
    expect(engine.state.nodes.some((n) => n.kind === "cache")).toBe(false);
  });

  it("respects the one-per-kind placement limit", () => {
    const engine = seedEngine();
    engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
    expect(engine.state.nodes.filter((n) => n.kind === "loadBalancer")).toHaveLength(1);
  });
});
