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
