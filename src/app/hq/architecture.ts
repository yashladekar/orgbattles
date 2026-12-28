export const parts = [
  "Client",
  "API",
  "Search",
  "Checkout",
  "Database",
  "Cache",
  "Index",
  "Queue",
];
export const libraries = [
  "React",
  "Express",
  "Fuse.js",
  "Zod",
  "pg",
  "lru-cache",
  "MiniSearch",
  "BullMQ",
];
export const graphKey = "orgbattle.blueprint.v1";
export type Diagram = {
  nodes: Record<number, number>;
  links: [number, number][];
  installed: number[];
};
export function example(): Diagram {
  return {
    nodes: { 0: 4, 1: 5, 2: 2, 3: 10, 4: 7, 5: 6 },
    links: [
      [0, 1],
      [1, 2],
      [1, 3],
      [2, 5],
      [3, 5],
      [5, 4],
    ],
    installed: [0, 1, 2, 3, 4, 5],
  };
}
export function restoreDiagram(value: string | null): Diagram {
  try {
    const g: Diagram = JSON.parse(value || "null");
    const ids = Object.keys(g.nodes).map(Number);
    if (
      ids.every(
        (i) =>
          Number.isInteger(i) &&
          parts[i] &&
          Number.isInteger(g.nodes[i]) &&
          g.nodes[i] >= 0 &&
          g.nodes[i] < 12,
      ) &&
      new Set(Object.values(g.nodes)).size === ids.length &&
      Array.isArray(g.links) &&
      g.links.length <= 56 &&
      g.links.every(([a, b]) => ids.includes(a) && ids.includes(b)) &&
      Array.isArray(g.installed) &&
      g.installed.every((i) => ids.includes(i))
    )
      return g;
  } catch {}
  return example();
}
export function inspect(g: Diagram) {
  const paths: number[][] = [];
  let error = "";
  const fail = (reason: string) => ({
    error: reason,
    paths: [] as number[][],
    tools: 0,
  });
  if (g.nodes[0] === undefined || g.nodes[4] === undefined)
    return fail("Place a Client and a Database.");
  function walk(path: number[]) {
    if (error) return;
    const n = path.at(-1)!;
    if (!g.installed.includes(n)) {
      error = "Fit " + libraries[n] + " to " + parts[n] + ".";
      return;
    }
    const next = g.links.filter(([a]) => a === n).map(([, b]) => b);
    if (n === 4) {
      if (next.length) error = "End the route at Database.";
      else if (!path.includes(1))
        error = "Route each client request through an API.";
      else paths.push(path);
      return;
    }
    if (!next.length) {
      error = parts[n] + " has no outgoing link.";
      return;
    }
    for (const b of next) {
      if (path.includes(b)) {
        error = "Loop at " + parts[b] + ". Remove a link.";
        return;
      }
      walk([...path, b]);
    }
  }
  walk([0]);
  if (error) return fail(error);
  const orphan = Object.keys(g.nodes)
    .map(Number)
    .find((n) => !paths.some((p) => p.includes(n)));
  if (orphan !== undefined)
    return fail("Connect or remove " + parts[orphan] + ".");
  const guards = [4, 2, 3];
  let tools = 0;
  guards.forEach((target, i) => {
    const relevant = paths.filter((p) => p.includes(target));
    if (
      relevant.length &&
      relevant.every(
        (p) => p.includes(5 + i) && p.indexOf(5 + i) < p.indexOf(target),
      )
    )
      tools |= 1 << i;
  });
  if (tools === 7) return fail("Choose at most two active defenses.");
  return { paths, tools, error: "" };
}
