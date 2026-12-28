import { it, expect } from "vitest";
import { career, inspect } from "../../scripts/foundry/career";
import { layout, insert, type Kind } from "../../scripts/foundry/engine";
import { readProgress } from "../../scripts/foundry/progress";
const lean: Kind[][] = [
  ["api", "queue", "worker", "auth", "receipt", "lock", "pay", "db", "reply"],
  [
    "api",
    "auth",
    "gate",
    "queue",
    "translate",
    "encrypt",
    "db",
    "notify",
    "reply",
  ],
  ["api", "analytics", "queue", "cache", "search", "rank", "reply"],
  ["api", "auth", "gate", "queue", "encrypt", "file", "db", "notify", "reply"],
];
it.each([0, 1, 2, 3])(
  "client %i accepts all four verified contracts",
  (job) => {
    const g = layout(lean[job]);
    const checks = [0, 1, 2, 3].map((stage) =>
      inspect(g, job, stage, stage > 1),
    );
    expect(checks.map((v) => [v.blocker, v.monthly])).toEqual(
      checks.map((v) => ["", v.monthly]),
    );
    expect(inspect(g, job, 2, false).ok).toBe(false);
  },
);
it("rejects late payment fixes, unconnected analytics and guest logging", () => {
  const base = layout(["api", "auth", "lock", "db", "reply"]);
  expect(inspect(base, 0, 0, false).ok).toBe(true);
  expect(inspect(base, 0, 1, false).ok).toBe(false);
  expect(
    inspect(layout(["api", "auth", "pay", "lock", "db", "reply"]), 0, 1, false)
      .ok,
  ).toBe(false);
  const loose = insert(
    layout(["api", "cache", "search", "rank", "reply"]),
    ["analytics"],
    200,
    200,
  );
  expect(inspect(loose, 2, 1, false)).toMatchObject({ ok: false, loose: 1 });
  expect(
    inspect(
      layout([
        "api",
        "auth",
        "db",
        "gate",
        "encrypt",
        "translate",
        "notify",
        "reply",
      ]),
      1,
      1,
      false,
    ).ok,
  ).toBe(false);
});
it("costs fall after refactoring and nonessential work can fail a cost review", () => {
  const graph = layout(lean[0]);
  const expensive = insert(graph, ["notify"], 400, 360, [8, 9]);
  expect(inspect(expensive, 0, 2, true).ok).toBe(true);
  expect(inspect(expensive, 0, 3, true).ok).toBe(false);
  expect(inspect(graph, 0, 3, true).debt).toBe(0);
  expect(
    inspect(layout(["api", "auth", "lock", "db", "reply"]), 0, 0, false).debt,
  ).toBeGreaterThan(0);
});
it("migrates old releases and restores earned tiers", () => {
  const old = readProgress(
    JSON.stringify({ job: 0, shipped: { 0: layout(lean[0]) }, drafts: {} }),
  );
  expect(old.wins[0]).toBe(1);
  expect(readProgress(JSON.stringify({ ...old, stages: [1] })).stages[0]).toBe(
    1,
  );
  expect(career([3, 2, 1, 0], ["Checkout"])).toEqual({
    contracts: 6,
    xp: 620,
    level: 3,
    tier: 3,
  });
});
