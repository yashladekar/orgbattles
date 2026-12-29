import { catalog, simulate, type Graph } from "./engine";

// A service contract pays for correct outcomes, including required rejections.
export const serviceFee = 10;
export function service(g: Graph, job: number) {
  const frames = simulate(g, job, true);
  const { customers, passed } = frames.at(-1)!;
  const failed = customers.length - passed;
  const index = customers.findIndex((c) => !c.ok);
  const first = customers[index];
  const node = g.nodes.find((n) => n.id === first?.at);
  const issue = first
    ? {
        index,
        name: first.name,
        result: first.result,
        at: first.at,
        station: node ? catalog[node.k][0] : "Workflow",
        tick: frames.findIndex((f) => f.customers[index].done),
      }
    : undefined;
  return {
    issue,
    failed,
    passed,
    satisfaction: Math.round((100 * passed) / customers.length),
    revenue: serviceFee * passed,
    lost: serviceFee * failed,
  };
}
export function portfolio(shipped: Record<number, Graph>) {
  const entries = Object.entries(shipped).map(
    ([key, g]) => [Number(key), service(g, Number(key))] as const,
  );
  const healthy = entries.filter(([, s]) => !s.issue).length;
  return {
    reports: Object.fromEntries(entries),
    revenue: entries.reduce((sum, [, s]) => sum + s.revenue, 0),
    reputation: entries.length
      ? Math.round((100 * healthy) / entries.length)
      : null,
  };
}
