import { describe, expect, it } from "vitest";
import { CONTRACTS, RIVAL_CLANS, WORLD_SPEC } from "@/registries/world";
import { seedEngine, runTicks, runUntilEnd } from "./helpers";
import type { SimulationEngine } from "@/simulation/engine";

const TPS = 30;

function seedWithNodes(seed: number): SimulationEngine {
  const engine = seedEngine(seed);
  engine.applyCommand({ type: "PLACE_NODE", kind: "cache" });
  engine.applyCommand({ type: "PLACE_NODE", kind: "loadBalancer" });
  return engine;
}

function advanceToTick(engine: SimulationEngine, targetTick: number): void {
  runTicks(engine, targetTick - engine.state.tick);
}

const CONTRACT_1 = CONTRACTS[0];
const CONTRACT_2 = CONTRACTS[1];

describe("world map system", () => {
  it("rivals grow deterministically and momentum spikes their rate", () => {
    const engine = seedEngine(42);
    runTicks(engine, 300); // 10s: before any momentum
    const pixel = engine.state.world.rivals.find((r) => r.id === "pixel-forge")!;
    const cloud = engine.state.world.rivals.find((r) => r.id === "cloud-titans")!;
    expect(Math.abs(pixel.users - 345)).toBeLessThanOrEqual(1); // ~1.15 x 300
    expect(Math.abs(cloud.users - 435)).toBeLessThanOrEqual(1); // ~1.45 x 300

    let rivalEvents = 0;
    engine.events.on("RIVAL_CAMPAIGN_STARTED", () => rivalEvents++);
    runTicks(engine, 600); // through 20s (cloud momentum runs 18s -> 30s)
    // Cloud base would be 1305 at tick 900 with no momentum; momentum adds extra.
    expect(cloud.users).toBeGreaterThan(1500);
    expect(rivalEvents).toBeGreaterThanOrEqual(1);

    const twin = seedEngine(42);
    runTicks(twin, 900);
    expect(twin.state.world.rivals.map((r) => r.users)).toEqual(
      engine.state.world.rivals.map((r) => r.users),
    );
  });

  it("earns cash income from served users", () => {
    const engine = seedWithNodes(3);
    runTicks(engine, 150);
    expect(engine.state.world.cash).toBeCloseTo(
      WORLD_SPEC.startCash + engine.state.resources.usersServed * WORLD_SPEC.incomePerServed,
      5,
    );
  });

  it("campaign costs cash, boosts traffic, expires, and cannot stack", () => {
    const launched = seedWithNodes(5);
    const control = seedWithNodes(5);
    runTicks(launched, 100);
    runTicks(control, 100);
    const cashBefore = launched.state.world.cash;

    launched.applyCommand({ type: "LAUNCH_CAMPAIGN" });
    expect(launched.state.world.cash).toBeCloseTo(cashBefore - WORLD_SPEC.campaignCost, 5);
    expect(launched.state.world.campaign).not.toBeNull();
    expect(launched.state.world.campaign!.ticksLeft).toBe(
      WORLD_SPEC.campaignDurationSec * TPS,
    );

    const cashAfterLaunch = launched.state.world.cash;
    launched.applyCommand({ type: "LAUNCH_CAMPAIGN" });
    expect(launched.state.world.cash).toBeCloseTo(cashAfterLaunch, 5);

    let launchedSpawns = 0;
    let controlSpawns = 0;
    launched.events.on("PACKET_SPAWNED", () => launchedSpawns++);
    control.events.on("PACKET_SPAWNED", () => controlSpawns++);
    runTicks(launched, 300);
    runTicks(control, 300);
    expect(launchedSpawns).toBeGreaterThan(controlSpawns * 1.2);

    let ended = 0;
    launched.events.on("CAMPAIGN_ENDED", () => ended++);
    runTicks(launched, WORLD_SPEC.campaignDurationSec * TPS - 300 + 1);
    expect(launched.state.world.campaign).toBeNull();
    expect(ended).toBe(1);
  });

  it("campaign is rejected when cash is short", () => {
    const engine = seedEngine(1);
    engine.state.world.cash = WORLD_SPEC.campaignCost - 1;
    engine.applyCommand({ type: "LAUNCH_CAMPAIGN" });
    expect(engine.state.world.campaign).toBeNull();
    expect(engine.state.world.cash).toBe(WORLD_SPEC.campaignCost - 1);
  });

  it("contract offers arrive on schedule and expire if ignored", () => {
    const engine = seedWithNodes(42);
    let offered: string | null = null;
    let expired: string | null = null;
    engine.events.on("CONTRACT_OFFERED", (e) => {
      offered = e.contractId;
    });
    engine.events.on("CONTRACT_EXPIRED", (e) => {
      expired = e.contractId;
    });

    advanceToTick(engine, CONTRACT_1.offeredAtSec * TPS);
    engine.tick(); // systems run with state.tick === offer tick
    expect(engine.state.world.offers.map((o) => o.id)).toEqual([CONTRACT_1.id]);
    expect(offered).toBe(CONTRACT_1.id);

    advanceToTick(engine, CONTRACT_1.offeredAtSec * TPS + CONTRACT_1.offerWindowSec * TPS - 1);
    engine.tick(); // sweep at ticksLeft = 1: still open
    expect(engine.state.world.offers).toHaveLength(1);
    engine.tick(); // expiry sweep at expiresAtTick
    expect(engine.state.world.offers).toHaveLength(0);
    expect(expired).toBe(CONTRACT_1.id);
  });

  it("accepting a contract pays out when the target is met", () => {
    const engine = seedWithNodes(7);
    advanceToTick(engine, CONTRACT_1.offeredAtSec * TPS);
    engine.tick();
    runTicks(engine, 2 * TPS); // wait to accept at 14s so the surge joins the window

    let accepted: string | null = null;
    let completed: string | null = null;
    engine.events.on("CONTRACT_ACCEPTED", (e) => {
      accepted = e.contractId;
    });
    engine.events.on("CONTRACT_COMPLETED", (e) => {
      completed = e.contractId;
    });

    engine.applyCommand({ type: "ACCEPT_CONTRACT", contractId: CONTRACT_1.id });
    expect(accepted).toBe(CONTRACT_1.id);
    expect(engine.state.world.activeContract?.id).toBe(CONTRACT_1.id);
    expect(engine.state.world.offers).toHaveLength(0);

    const cashBefore = engine.state.world.cash;
    const servedBefore = engine.state.resources.usersServed;
    runTicks(engine, CONTRACT_1.durationSec * TPS);

    expect(engine.state.resources.usersServed - servedBefore).toBeGreaterThanOrEqual(
      CONTRACT_1.targetUsers,
    );
    expect(completed).toBe(CONTRACT_1.id);
    expect(engine.state.world.activeContract).toBeNull();
    expect(engine.state.world.completedContracts).toContain(CONTRACT_1.id);
    expect(engine.state.world.contractScoreBonus).toBeCloseTo(CONTRACT_1.scoreBonus, 10);
    // Cash gain includes income on top of the payout.
    expect(engine.state.world.cash - cashBefore).toBeGreaterThanOrEqual(CONTRACT_1.payoutCash);
  });

  it("failing a contract costs trust and pays nothing", () => {
    const failing = seedEngine(41);
    const control = seedEngine(41);

    advanceToTick(failing, CONTRACT_1.offeredAtSec * TPS);
    advanceToTick(control, CONTRACT_1.offeredAtSec * TPS);
    failing.tick();
    control.tick();
    runTicks(failing, 2 * TPS);
    runTicks(control, 2 * TPS);

    let failed: string | null = null;
    failing.events.on("CONTRACT_FAILED", (e) => {
      failed = e.contractId;
    });
    failing.applyCommand({ type: "ACCEPT_CONTRACT", contractId: CONTRACT_1.id });
    const cashAtAccept = failing.state.world.cash;

    runTicks(failing, CONTRACT_1.durationSec * TPS + 2);
    runTicks(control, CONTRACT_1.durationSec * TPS + 2);

    expect(failed).toBe(CONTRACT_1.id);
    expect(failing.state.world.activeContract).toBeNull();
    expect(failing.state.world.completedContracts).toHaveLength(0);
    expect(failing.state.world.contractScoreBonus).toBe(0);
    expect(failing.state.world.cash).toBeLessThan(cashAtAccept + CONTRACT_1.payoutCash);
    expect(failing.state.resources.trust).toBeCloseTo(
      control.state.resources.trust - WORLD_SPEC.contractFailTrustPenalty,
      6,
    );
  });

  it("rank tracks rivals overtaking the player", () => {
    const fresh = seedEngine(5);
    expect(fresh.state.world.rank).toBe(1);
    runTicks(fresh, 300);
    // Rivals have 345 and 435 users; the unmitigated player serves fewer.
    expect(fresh.state.world.rank).toBe(3);

    const played = seedWithNodes(42);
    runUntilEnd(played);
    expect(played.state.phase).toBe("victory");
    const ahead = played.state.world.rivals.filter(
      (r) => r.users > played.state.resources.usersServed,
    ).length;
    expect(played.state.world.rank).toBe(ahead + 1);
  });

  it("final score applies contract bonus and rank multiplier", () => {
    const engine = seedWithNodes(9);
    engine.state.world.contractScoreBonus = 0.2;
    runUntilEnd(engine);
    expect(engine.state.phase).toBe("victory");
    const rankBonus = WORLD_SPEC.rankBonuses[engine.state.world.rank - 1];
    const expected =
      engine.state.resources.usersServed *
      engine.state.product.scoreMultiplier *
      1.2 *
      rankBonus;
    expect(Math.abs(engine.state.resources.score - expected)).toBeLessThan(1e-9);
  });

  it("restart resets the world state", () => {
    const engine = seedWithNodes(2);
    advanceToTick(engine, CONTRACT_1.offeredAtSec * TPS + 1);
    engine.applyCommand({ type: "LAUNCH_CAMPAIGN" });
    engine.applyCommand({ type: "ACCEPT_CONTRACT", contractId: CONTRACT_1.id });
    runTicks(engine, 60);

    engine.applyCommand({ type: "RESTART", seed: 2 });
    const world = engine.state.world;
    expect(world.cash).toBe(WORLD_SPEC.startCash);
    expect(world.rivals.every((r) => r.users === 0)).toBe(true);
    expect(world.campaign).toBeNull();
    expect(world.offers).toHaveLength(0);
    expect(world.activeContract).toBeNull();
    expect(world.rank).toBe(1);
    expect(RIVAL_CLANS.length).toBe(2);
    expect(CONTRACT_2.id).toBe("orbit-cloud");
  });
});
