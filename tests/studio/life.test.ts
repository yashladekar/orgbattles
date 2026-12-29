import { it, expect } from "vitest";
import { construction, patrol } from "../../src/app/hq/campusLife";
import { freshGuild } from "../../src/app/hq/forecast";
import { incident, verifyRepair } from "../../src/app/hq/incidents";
import { example } from "../../src/app/hq/architecture";
import { playBattle } from "../../src/app/hq/battleModel";
it("preserves the upgrade clock and finds unobstructed neighboring steps", () => {
  const { buildings } = freshGuild(0);
  const b = { ...buildings[0], upgradeStartedAt: 500, upgradeEndsAt: 10500 };
  expect(construction(b, 5500)).toEqual({
    stage: "Install",
    seconds: 5,
    progress: 0.5,
  });
  expect(construction(b, 10000)?.stage).toBe("Test");
  const path = patrol(buildings, buildings[1], buildings[0]);
  expect(path.length).toBeGreaterThan(1);
  path.forEach((p, i) => {
    expect(buildings.some((b) => p.x === b.x && p.y === b.y)).toBe(false);
    if (i)
      expect(
        Math.abs(p.x - path[i - 1].x) + Math.abs(p.y - path[i - 1].y),
      ).toBe(1);
  });
});
it("ties battle readouts to engine counters", () => {
  const frames = playBattle(freshGuild(0), 3);
  expect(frames.length).toBeGreaterThan(10);
  expect(frames.every((f) => f.users === f.hits + f.served)).toBe(true);
  expect(frames.at(-1)!.lost).toBeGreaterThan(0);
});
it("verifies three incidents by replaying demand", () => {
  for (let i = 0; i < 3; i++) {
    expect(verifyRepair(i, incident(i)).ok).toBe(false);
    const g = example();
    if (i) {
      const n = 5 + i;
      g.nodes[n] = i === 1 ? 1 : 9;
      g.installed.push(n);
      g.links = g.links.filter(([a, b]) => a !== 1 || b !== i + 1);
      g.links.push([1, n], [n, i + 1]);
    }
    const result = verifyRepair(i, g);
    expect(result.ok).toBe(true);
  }
});
