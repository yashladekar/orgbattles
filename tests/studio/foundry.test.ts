import { it, expect } from "vitest";
import {
  catalog,
  simulate,
  layout,
  chain,
  link,
  insert,
  remove,
  cost,
  starterKinds,
  type Kind,
} from "../../scripts/foundry/engine";
const run = (keys: Kind[], job = 0, rush = false) =>
  simulate(layout(keys), job, rush).at(-1)!;
const booking: Kind[] = ["api", "auth", "lock", "db", "notify", "reply"];
it("rejects the second buyer before any duplicate write", () => {
  const g = layout(starterKinds[0]);
  expect(simulate(g, 0).at(-1)?.writes).toEqual(["A12", "A12", "B07", "C03"]);
  const fixed = insert(g, ["lock"], 630, 121, [2, 3]);
  expect(simulate(fixed, 0).at(-1)).toMatchObject({
    passed: 4,
    writes: ["A12", "B07", "C03"],
  });
  expect(cost(fixed)).toEqual({ build: 335, care: 32 });
  expect(simulate(remove(fixed, 6), 0).at(-1)?.errors).toBe(4);
  expect(run(["api", "auth", "db", "lock", "reply"]).passed).toBe(0);
});
it("recognizes results from connected actions and never from loose parts", () => {
  expect(Object.keys(catalog)).toHaveLength(20);
  expect(
    run(["api", "auth", "gate", "translate", "encrypt", "notify", "reply"], 1),
  ).toMatchObject({ passed: 4, alerts: 3 });
  expect(
    run(["api", "auth", "gate", "notify", "translate", "encrypt", "reply"], 1)
      .errors,
  ).toBeGreaterThan(0);
  expect(run(["api", "cache", "search", "rank", "reply"], 2)).toMatchObject({
    hits: 2,
    passed: 4,
  });
  expect(
    run(["api", "auth", "gate", "encrypt", "file", "notify", "reply"], 3),
  ).toMatchObject({ passed: 4, alerts: 3 });
  const loose = insert(
    layout(["api", "reply"]),
    ["db", "timer", "notify"],
    660,
    335,
  );
  expect(simulate(loose, 0).at(-1)?.skills).toEqual([]);
});
it("blocks loops and lets reusable chains run again in a different graph", () => {
  const g = layout(booking);
  expect(() => link(g, 4, 2)).toThrow();
  expect(() => chain(g, 2, 6)).toThrow();
  const piece = chain(g, 2, 4);
  expect(piece).toEqual(["auth", "lock", "db"]);
  const copy = insert(layout(["api", "reply"]), piece, 250, 121, [1, 2]);
  expect(simulate(copy, 0).at(-1)?.passed).toBe(4);
});
it("marks outages, recovers and returns a receipt for a delayed retry", () => {
  const g = layout(booking);
  g.nodes[3].off = true;
  expect(simulate(g, 0).at(-1)?.writes).toEqual([]);
  g.nodes[3].off = false;
  expect(simulate(g, 0).at(-1)?.passed).toBe(4);
  const surge = run(
    ["api", "queue", "worker", "auth", "receipt", "lock", "pay", "db", "reply"],
    0,
    true,
  );
  expect(surge.skills).toContain("Retry recovery");
  expect(surge).toMatchObject({ passed: 8, sales: 5 });
});
it("tracks overload, cache misses, load balancing and impatient customers", () => {
  expect(
    run(["api", "search", "reply"], 2, true).customers.filter(
      (q) => q.result === "Overloaded",
    ),
  ).toHaveLength(6);
  const g = link(
    link(layout(["api", "split", "analytics", "reply"]), 2, 4),
    3,
    4,
  );
  expect(simulate(g, 2).at(-1)?.visits).toBe(2);
  expect(
    run(["api", "timer", "timer", "timer", "timer", "timer", "notify", "reply"])
      .customers[0].result,
  ).toBe("Timed out");
});
it("returns the highest-rated inventory item on both live and cached searches", () => {
  const events = simulate(
    layout(["api", "cache", "search", "rank", "reply"]),
    2,
  ).flatMap((frame) => frame.events);
  expect(events.filter((e) => e.msg.startsWith("Gel pen"))).toHaveLength(2);
  expect(events.filter((e) => e.msg.startsWith("Daypack"))).toHaveLength(2);
});

it("distinguishes a correct rejection from a rejected retry", () => {
  const wave = run(
    ["api", "queue", "worker", "auth", "lock", "db", "notify", "reply"],
    0,
    true,
  );
  expect(wave.customers[1]).toMatchObject({
    ok: true,
    result: "Seat unavailable",
  });
  expect(wave.customers[7]).toMatchObject({
    ok: false,
    result: "Retry needs receipt",
  });
});

it("reports late translation separately from an unprotected message", () => {
  const wrong = run(
    ["api", "auth", "gate", "encrypt", "notify", "translate", "reply"],
    1,
  );
  expect(wrong.customers[0].result).toBe("Sent before translation");
  expect(wrong.customers[2]).toMatchObject({
    ok: true,
    result: "Guest blocked",
  });
  expect(
    run(["api", "auth", "gate", "translate", "notify", "reply"], 1).customers[0]
      .result,
  ).toBe("Unsafe delivery");
});

it("supports all four rush contracts with their starter layouts and inserted parts", () => {
  const fixes: [Kind, Kind][][] = [
    [
      ["auth", "lock"],
      ["api", "queue"],
      ["auth", "receipt"],
      ["queue", "worker"],
    ],
    [["gate", "translate"]],
    [
      ["api", "cache"],
      ["api", "queue"],
    ],
    [
      ["gate", "encrypt"],
      ["api", "queue"],
    ],
  ];
  fixes.forEach((steps, i) => {
    let g = layout(starterKinds[i]);
    for (const [after, k] of steps) {
      const a = g.nodes.find((n) => n.k === after)!;
      const e = g.edges.find(([id]) => id === a.id)!;
      const b = g.nodes.find((n) => n.id === e[1])!;
      g = insert(g, [k], (a.x + b.x) / 2, (a.y + b.y) / 2, e);
    }
    const wave = simulate(g, i, true).at(-1)!;
    expect(wave.passed).toBe(8);
    expect(wave.customers.every((c) => c.ok)).toBe(true);
  });
});

it("never consumes search capacity on a cache hit", () => {
  const result = run(["api", "cache", "search", "rank", "reply"], 2);
  expect(result.hits).toBe(2);
  expect(result.customers.every((c) => c.ok)).toBe(true);
});
