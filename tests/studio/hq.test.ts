import { it, expect } from "vitest";
import { freshGuild, preview } from "../../src/app/hq/forecast";
import {
  startUpgrade,
  repositionBuilding,
  tickMeta,
  buildShiftConfig,
} from "../../src/meta/metaEngine";
it("rehearses identical demand without spending cash or applying a shift", () => {
  const guild = freshGuild(0),
    before = JSON.stringify(guild);
  const a = preview(guild);
  expect(a).toEqual(preview(guild));
  expect(a.length).toBeGreaterThan(0);
  expect(a.at(-1)?.phase).not.toBe("running");
  expect(JSON.stringify(guild)).toEqual(before);
});
it("compares the actual next cache level and completes upgrades at the deadline", () => {
  const m = freshGuild(0),
    cache = m.buildings.find((b) => b.kind === "cache")!;
  const upgrade = startUpgrade(m, cache.id, 0);
  expect(upgrade.ok).toBe(true);
  const ready = tickMeta(upgrade.meta, 45000);
  expect(
    buildShiftConfig(tickMeta(upgrade.meta, 44999))?.cacheCapacityMul,
  ).toBe(1);
  expect(buildShiftConfig(ready)?.cacheCapacityMul).toBe(1.15);
  expect(preview(m, cache)).toEqual(preview(ready));
  expect(preview(m)).not.toEqual(preview(ready));
});
it("rejects occupied tiles without changing guild progress", () => {
  const g = freshGuild(0),
    [a, b] = g.buildings;
  expect(repositionBuilding(g, a.id, b.x, b.y)).toBe(g);
  expect(new Set(g.buildings.map((b) => [b.x, b.y].join())).size).toBe(3);
});
import {
  campus,
  network,
  deployment,
  relocate,
} from "../../src/app/hq/layoutModel";
it("uses the live shift configuration to reward shorter working routes", () => {
  const g = freshGuild(0),
    fixed = relocate(g, 3, 4, 2);
  expect(network(g.buildings)).toMatchObject({ delay: 12, efficiency: 76 });
  expect(network(fixed.buildings)).toMatchObject({ delay: 0, efficiency: 100 });
  expect(deployment(fixed)!.serverCapacityMul).toBeGreaterThan(
    deployment(g)!.serverCapacityMul,
  );
  expect(preview(fixed).at(-1)!.users).toBeGreaterThan(
    preview(g).at(-1)!.users,
  );
});
it("blocks overlong links, then resumes once reconnected", () => {
  const far = relocate(freshGuild(0), 2, 8, 4);
  expect(network(far.buildings).broken).toBe(true);
  expect(deployment(far)).toBeNull();
  expect(preview(far)).toEqual([]);
  expect(deployment(relocate(far, 2, 1, 2))).not.toBeNull();
});
it("unlocks physical cooling tiles as server levels rise", () => {
  const g = freshGuild(0);
  expect(relocate(g, 1, 4, 5)).toBe(g);
  const expanded = {
    ...g,
    buildings: g.buildings.map((b) =>
      b.kind === "server" ? { ...b, level: 2 } : b,
    ),
  };
  expect(campus(expanded.buildings)).toHaveLength(49);
  const cooled = relocate(relocate(expanded, 3, 3, 3), 1, 4, 5);
  expect(network(cooled.buildings).cooling).toBe(20);
  expect(deployment(cooled)!.serverMaxHeatMul).toBeCloseTo(1.26);
  expect(relocate(cooled, 3, 4, 5)).toBe(cooled);
  expect(
    campus(cooled.buildings.map((b) => ({ ...b, level: 3 }))),
  ).toHaveLength(53);
});
it("penalizes crowded server sides independently of cable length", () => {
  const hot = relocate(relocate(freshGuild(0), 1, 3, 1), 3, 3, 2);
  expect(network(hot.buildings)).toMatchObject({
    cooling: -15,
    delay: 0,
    efficiency: 85,
  });
});
import {
  serializeMeta,
  deserializeMeta,
} from "../../src/persistence/metaStore";
it("unlocks fan tiles at completion and restores their placement on reload", () => {
  const upgrade = startUpgrade(tickMeta(freshGuild(0), 50000), 1, 50000);
  expect(upgrade.ok).toBe(true);
  expect(campus(tickMeta(upgrade.meta, 109999).buildings)).toHaveLength(45);
  const ready = tickMeta(upgrade.meta, 110000);
  expect(campus(ready.buildings)).toHaveLength(49);
  const moved = relocate(ready, 1, 4, 5);
  const saved = deserializeMeta(serializeMeta(moved))!;
  expect(network(saved.buildings).vents).toBe(true);
  expect(saved).toEqual(moved);
});
