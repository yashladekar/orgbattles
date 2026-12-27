import { describe, expect, it } from "vitest";
import {
  applyShiftResult,
  buildShiftConfig,
  createInitialMeta,
  leagueFor,
  repositionBuilding,
  startUpgrade,
  tickMeta,
} from "@/meta/metaEngine";
import { deserializeMeta, serializeMeta } from "@/persistence/metaStore";
import { META_SPEC } from "@/registries/buildings";
import type { BuildingKind, MetaState } from "@/types";

const T0 = 1_000_000;

function withLevel(meta: MetaState, kind: BuildingKind, level: number): MetaState {
  return {
    ...meta,
    buildings: meta.buildings.map((b) => (b.kind === kind ? { ...b, level } : b)),
  };
}

describe("meta engine", () => {
  it("creates a starter guild with L1 buildings", () => {
    const meta = createInitialMeta(T0);
    expect(meta.version).toBe(1);
    expect(meta.cash).toBe(META_SPEC.startCash);
    expect(meta.users).toBe(0);
    expect(meta.trophies).toBe(0);
    expect(meta.buildings.map((b) => b.kind).sort()).toEqual([
      "cache",
      "loadBalancer",
      "server",
    ]);
    expect(meta.buildings.every((b) => b.level === 1 && b.upgradeEndsAt === null)).toBe(
      true,
    );
    expect(meta.lastSeenAt).toBe(T0);
  });

  it("startUpgrade deducts cash, sets a real-time timer, and rejects invalid tries", () => {
    const base = createInitialMeta(T0);
    const poor = startUpgrade({ ...base, cash: 100 }, 1, T0);
    expect(poor.ok).toBe(false);
    expect(poor.meta.cash).toBe(100);

    const rich = { ...base, cash: 500 };
    const started = startUpgrade(rich, 1, T0); // building 1 = server
    expect(started.ok).toBe(true);
    expect(started.meta.cash).toBe(100);
    const server = started.meta.buildings.find((b) => b.id === 1)!;
    expect(server.upgradeEndsAt).toBe(T0 + 60_000);

    // already upgrading
    expect(startUpgrade(started.meta, 1, T0).ok).toBe(false);

    // max level
    const maxed = { ...withLevel(started.meta, "server", 5), cash: 99_999 };
    const serverId = maxed.buildings.find((b) => b.kind === "server")!.id;
    expect(startUpgrade(maxed, serverId, T0).ok).toBe(false);
  });

  it("tickMeta completes upgrades once their timer passes", () => {
    const rich = { ...createInitialMeta(T0), cash: 500 };
    const started = startUpgrade(rich, 1, T0).meta;

    const mid = tickMeta(started, T0 + 30_000);
    const serverMid = mid.buildings.find((b) => b.kind === "server")!;
    expect(serverMid.level).toBe(1);
    expect(serverMid.upgradeEndsAt).toBe(T0 + 60_000);

    const done = tickMeta(started, T0 + 60_000);
    const serverDone = done.buildings.find((b) => b.kind === "server")!;
    expect(serverDone.level).toBe(2);
    expect(serverDone.upgradeEndsAt).toBeNull();
  });

  it("accrues idle income up to the storage cap", () => {
    const meta = { ...createInitialMeta(T0), cash: 100 };
    const after = tickMeta(meta, T0 + 10_000); // 10s x $2/s (server L1)
    expect(after.cash).toBeCloseTo(120, 6);
    expect(after.lastSeenAt).toBe(T0 + 10_000);

    const capped = tickMeta({ ...meta, cash: 990 }, T0 + 10_000);
    expect(capped.cash).toBe(1000); // L1 cashCap

    const lvl2 = withLevel(meta, "server", 2);
    expect(tickMeta(lvl2, T0 + 10_000).cash).toBeCloseTo(100 + 30, 6); // $3/s
  });

  it("derives the shift loadout from building levels", () => {
    const meta = createInitialMeta(T0);
    const base = buildShiftConfig(meta);
    expect(base).not.toBeNull();
    expect(base!.preplaced).toEqual(["cache", "loadBalancer"]);
    expect(base!.serverCapacityMul).toBe(1);
    expect(base!.serverMaxHeatMul).toBe(1);
    expect(base!.cacheCapacityMul).toBe(1);
    expect(base!.lbCapacityMul).toBe(1);

    const upgraded = withLevel(withLevel(withLevel(meta, "server", 3), "cache", 2), "loadBalancer", 2);
    const cfg = buildShiftConfig(upgraded);
    expect(cfg).not.toBeNull();
    expect(cfg!.serverCapacityMul).toBeCloseTo(1.12);
    expect(cfg!.serverMaxHeatMul).toBeCloseTo(1.1);
    expect(cfg!.cacheCapacityMul).toBeCloseTo(1.15);
    expect(cfg!.lbCapacityMul).toBeCloseTo(1.1);

    const noCache = {
      ...meta,
      buildings: meta.buildings.filter((b) => b.kind !== "cache"),
    };
    const cfgNoCache = buildShiftConfig(noCache);
    expect(cfgNoCache).not.toBeNull();
    expect(cfgNoCache!.preplaced).toEqual(["loadBalancer"]);
    expect(cfgNoCache!.cacheCapacityMul).toBe(1);
  });

  it("blocks shifts when the guild has no Server HQ (stale-flag fixture)", () => {
    const meta = createInitialMeta(T0);
    const serverless: MetaState = {
      ...meta,
      buildings: meta.buildings
        .filter((b) => b.kind !== "server")
        .map((b) => ({ ...b, level: 5 })),
    };
    expect(buildShiftConfig(serverless)).toBeNull();
    // a blocked run must not charge money or occupy anything
    expect(serverless.cash).toBe(meta.cash);
    expect(serverless.shiftsPlayed).toBe(meta.shiftsPlayed);
  });

  it("pays no idle income without a Server HQ", () => {
    const meta = createInitialMeta(T0);
    const serverless = {
      ...meta,
      buildings: meta.buildings.filter((b) => b.kind !== "server"),
    };
    const after = tickMeta(serverless, T0 + 10_000);
    expect(after.cash).toBe(serverless.cash);
  });

  it("applyShiftResult grants rewards on victory by rank", () => {
    const meta = createInitialMeta(T0);
    const first = applyShiftResult(
      meta,
      { phase: "victory", usersServed: 1000, rank: 1, score: 5000 },
      T0 + 60_000,
    );
    expect(first.delta.cash).toBe(250); // 1000 x 0.1 + 150 rank-1 bonus
    expect(first.delta.users).toBe(1000);
    expect(first.delta.trophies).toBe(12);
    expect(first.meta.shiftsPlayed).toBe(1);
    expect(first.meta.shiftWins).toBe(1);
    expect(first.meta.bestScore).toBe(5000);

    const third = applyShiftResult(
      meta,
      { phase: "victory", usersServed: 1000, rank: 3, score: 100 },
      T0,
    );
    expect(third.delta.cash).toBe(100);
    expect(third.delta.trophies).toBe(2);
    const second = applyShiftResult(
      meta,
      { phase: "victory", usersServed: 500, rank: 2, score: 100 },
      T0,
    );
    expect(second.delta.trophies).toBe(5);
  });

  it("clamps rewards at the storage caps", () => {
    const meta = { ...createInitialMeta(T0), cash: 950, users: 5800 };
    const res = applyShiftResult(
      meta,
      { phase: "victory", usersServed: 1000, rank: 1, score: 1 },
      T0,
    );
    expect(res.meta.cash).toBe(1000); // L1 cashCap
    expect(res.delta.cash).toBe(50);
    expect(res.meta.users).toBe(6000); // L1 usersCap
    expect(res.delta.users).toBe(200);
  });

  it("defeat costs trophies and grants no rewards", () => {
    const meta = { ...createInitialMeta(T0), cash: 400, trophies: 3 };
    const res = applyShiftResult(
      meta,
      { phase: "defeat", usersServed: 800, rank: 3, score: 0 },
      T0,
    );
    expect(res.meta.cash).toBe(400);
    expect(res.meta.users).toBe(0);
    expect(res.meta.trophies).toBe(0);
    expect(res.delta.trophies).toBe(-3);
    expect(res.meta.shiftsPlayed).toBe(1);
    expect(res.meta.shiftWins).toBe(0);
  });

  it("repositions buildings within the grid and blocks collisions", () => {
    const meta = createInitialMeta(T0);
    const server = meta.buildings.find((b) => b.kind === "server")!;

    const moved = repositionBuilding(meta, server.id, 0, 0);
    expect(moved.buildings.find((b) => b.id === server.id)).toMatchObject({ x: 0, y: 0 });

    const clamped = repositionBuilding(meta, server.id, 99, -5);
    expect(clamped.buildings.find((b) => b.id === server.id)).toMatchObject({ x: 8, y: 0 });

    const cache = meta.buildings.find((b) => b.kind === "cache")!;
    const blocked = repositionBuilding(meta, server.id, cache.x, cache.y);
    expect(blocked).toBe(meta);
  });

  it("picks the league tier from trophies", () => {
    const base = createInitialMeta(T0);
    expect(leagueFor({ ...base, trophies: 0 }).name).toBe("Bronze Guild");
    expect(leagueFor({ ...base, trophies: 59 }).name).toBe("Bronze Guild");
    expect(leagueFor({ ...base, trophies: 60 }).name).toBe("Silver Guild");
    expect(leagueFor({ ...base, trophies: 150 }).name).toBe("Gold Guild");
    expect(leagueFor({ ...base, trophies: 300 }).name).toBe("Global Guild");
    expect(leagueFor({ ...base, trophies: 9999 }).name).toBe("Global Guild");
  });
});

describe("meta persistence", () => {
  it("roundtrips through serialize/deserialize", () => {
    const meta = createInitialMeta(T0);
    const raw = serializeMeta(meta);
    expect(deserializeMeta(raw)).toEqual(meta);
  });

  it("rejects missing, corrupt or wrong-version saves", () => {
    expect(deserializeMeta(null)).toBeNull();
    expect(deserializeMeta("not json")).toBeNull();
    expect(deserializeMeta(JSON.stringify({ version: 2, buildings: [] }))).toBeNull();
    expect(deserializeMeta(JSON.stringify({ version: 1 }))).toBeNull();
  });

  it("repairs a server-less save with a starter Server HQ", () => {
    const meta = createInitialMeta(T0);
    const serverless: MetaState = {
      ...meta,
      buildings: meta.buildings.filter((b) => b.kind !== "server"),
    };
    const repaired = deserializeMeta(serializeMeta(serverless));
    expect(repaired).not.toBeNull();
    expect(repaired!.buildings.some((b) => b.kind === "server")).toBe(true);
    expect(repaired!.buildings.filter((b) => b.kind === "cache")).toHaveLength(1);
    expect(repaired!.buildings.filter((b) => b.kind === "loadBalancer")).toHaveLength(1);
    // the repaired base passes the deployment gate
    expect(buildShiftConfig(repaired!)).not.toBeNull();
  });

  it("repairs a save with no buildings at all", () => {
    const meta = createInitialMeta(T0);
    const empty: MetaState = { ...meta, buildings: [] };
    const repaired = deserializeMeta(serializeMeta(empty));
    expect(repaired).not.toBeNull();
    expect(repaired!.buildings).toHaveLength(1);
    expect(repaired!.buildings[0].kind).toBe("server");
    expect(buildShiftConfig(repaired!)).not.toBeNull();
  });
});

it("earns at the old rate until server upgrade completion even across a long absence", () => {
 const meta=createInitialMeta(1_000)
 meta.cash=0
 const server=meta.buildings.find(b=>b.kind==="server")!
 server.upgradeStartedAt=1000
 server.upgradeEndsAt=61000
 const single=tickMeta(meta,71000)
 const stepped=tickMeta(tickMeta(meta,61000),71000)
 expect(single.cash).toBe(150)
 expect(stepped.cash).toBe(single.cash)
})
