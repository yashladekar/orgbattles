import { example, inspect, type Diagram } from "./architecture";
import { playBattle, readChallenge, rivals } from "./battleModel";

export const tickets = [
  [
    "Hot database",
    "Repeat orders hit storage even with a warm cache. Keep both shopping paths and stop the bypass.",
    "Trace Checkout. Remove the direct link to Database and keep its route through Cache.",
  ],
  [
    "Slow search",
    "The catalog scans every search. Keep checkout running and route every search through a working index.",
    "Add Index and fit MiniSearch. Replace API → Search with API → Index → Search.",
  ],
  [
    "Stalled orders",
    "A queue is online, but it only sees completed orders. Buffer requests before checkout.",
    "Remove API → Checkout, Checkout → Queue and Queue → Cache. Connect API → Queue → Checkout → Cache.",
  ],
];
export function incident(id: number) {
  const g = example();
  if (id === 0) g.links.push([3, 4]);
  if (id === 2) {
    g.nodes[7] = 9;
    g.installed.push(7);
    g.links = g.links.filter(([a]) => a !== 3);
    g.links.push([3, 7], [7, 5]);
  }
  return g;
}
export function verifyRepair(id: number, g: Diagram) {
  const r = inspect(g);
  if (r.error) return { ok: false, text: r.error };
  if (
    ![2, 3].every((target) =>
      r.paths.some(
        (p) => p.includes(target) && !p.includes(target === 2 ? 3 : 2),
      ),
    )
  )
    return {
      ok: false,
      text: "Keep separate paths for browsing and checkout.",
    };
  if (!r.paths.every((p) => p.includes(2) || p.includes(3)))
    return {
      ok: false,
      text: "Unexpected route bypasses both customer actions.",
    };
  if (!(r.tools & (1 << id)))
    return {
      ok: false,
      text: "The incident still reproduces. Trace the affected branch and check the order of its stations.",
    };
  const model = readChallenge(rivals[1][1])!.m;
  const replay = (tools: number) => playBattle(model, 1 << id, tools).at(-1)!;
  const before = replay(0),
    after = replay(r.tools);
  return {
    ok: after.phase === "victory" && after.lost < before.lost,
    text:
      "Same demand · " +
      before.lost +
      " → " +
      after.lost +
      " dropped requests · Peak heat " +
      before.peak +
      "% → " +
      after.peak +
      "%",
  };
}
