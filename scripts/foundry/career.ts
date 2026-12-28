import { cost, simulate, type Graph } from "./engine";
export const stages = [
  "Launch",
  "Change request",
  "Peak traffic",
  "Cost review",
];
export const upgrades = [
  "Starter studio",
  "Monitoring rack",
  "Review terrace",
  "Engineering campus",
];
export const limits = [55, 51, 37, 52];
export const requests = [
  "Finance wants exactly one payment per successful booking. Reserve the seat before charging.",
  "Compliance needs a protected record of every member message. Never log a guest.",
  "Merchandising wants one analytics event per search, including cache hits.",
  "Operations needs a protected audit record for every uploaded file after File store. Never log a guest.",
];
export function requirement(job: number, stage: number) {
  return [
    "Pass the client wave with every component online.",
    requests[job],
    "Keep the change request working under eight simultaneous or retried requests.",
    "Keep the peak contract and cut monthly operating cost to $" +
      limits[job] +
      " or less.",
  ][stage];
}
export function inspect(g: Graph, job: number, stage: number, rush: boolean) {
  const normal = simulate(g, job, false).at(-1)!,
    peak = simulate(g, job, true).at(-1)!;
  const end = rush ? peak : normal;
  const reachable = new Set(
    g.nodes.filter((n) => n.k === "api").map((n) => n.id),
  );
  const useful = new Set(
    g.nodes.filter((n) => n.k === "reply").map((n) => n.id),
  );
  for (let i = 0; i < g.nodes.length; i++)
    for (const [a, b] of g.edges) {
      if (reachable.has(a)) reachable.add(b);
      if (useful.has(b)) useful.add(a);
    }
  const loose = g.nodes.filter(
    (n) => !reachable.has(n.id) || !useful.has(n.id),
  ).length;
  const missed = peak.customers.length - peak.passed;
  const late = peak.customers.filter((c) => c.result === "Timed out").length;
  const debt = loose * 5 + missed * 3 + late * 2;
  const monthly = cost(g).care + debt;
  const changed = end.customers.every((c) => c.changeMet);
  const blocker = g.nodes.some((n) => n.off)
    ? "Repair offline equipment."
    : end.passed !== end.customers.length
      ? "Fix failing requests."
      : stage > 0 && !changed
        ? requests[job]
        : stage >= 2 && !rush
          ? "Switch to Rush ×8 to verify peak traffic."
          : stage === 3 && monthly > limits[job]
            ? "Remove unused equipment or simplify the path."
            : "";
  return {
    monthly,
    debt,
    missed,
    loose,
    late,
    blocker,
    skills: end.skills,
    ok: !blocker,
  };
}
export function career(wins: number[], skills: string[]) {
  const contracts = wins.reduce((a, b) => a + b, 0);
  const xp = contracts * 100 + skills.length * 20;
  return {
    contracts,
    xp,
    level: 1 + Math.floor(xp / 250),
    tier:
      Number(contracts >= 1) + Number(contracts >= 3) + Number(contracts >= 6),
  };
}
