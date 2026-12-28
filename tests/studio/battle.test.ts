import { it, expect } from "vitest";
import {
  breachStars,
  blueprint,
  readChallenge,
  rivals,
  playBattle,
  cost,
} from "../../src/app/hq/battleModel";
it("replays the same battle from a public building code without exposing funds", () => {
  for (const [, code] of rivals) {
    const { m } = readChallenge(code)!;
    const before = JSON.stringify(m);
    const replay = readChallenge(blueprint({ ...m, cash: 9999 }, 3))!;
    expect(playBattle(m, 3)).toEqual(playBattle(replay.m, replay.mask));
    expect(JSON.stringify(m)).toEqual(before);
    expect(playBattle(m, 3).at(-1)?.phase).toBe(
      code === rivals[2][1] ? "victory" : "defeat",
    );
  }
});
it("rejects invalid tiles, overlaps, event masks and levels", () => {
  for (const c of [
    "OB1-162112120-8",
    "OB1-162112112-1",
    "OB1-145112120-0",
    "OB1-962112120-1",
    "",
  ])
    expect(readChallenge(c)).toBeNull();
  expect(cost(5)).toBe(100);
});

it("awards one, two and three stars for escalating impact", () => {
  const score = (peak: number, trust = 100, phase = "victory") =>
    breachStars({ peak, trust, phase });
  expect([score(59), score(60), score(85), score(100, 40, "defeat")]).toEqual([
    0, 1, 2, 3,
  ]);
  expect([score(20, 90), score(20, 70)]).toEqual([1, 2]);
});
it("replays protected routes and caps the clock at 60 seconds", () => {
  const { m } = readChallenge(rivals[1][1])!;
  const guarded = readChallenge(blueprint(m, 1, 1))!;
  const last = playBattle(guarded.m, guarded.mask, guarded.tools).at(-1)!;
  expect(last.peak).toBeLessThan(playBattle(m, 1).at(-1)!.peak);
  expect(last.time).toBe(60);
});
