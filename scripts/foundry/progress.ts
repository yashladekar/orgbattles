import { readMarket, type CustomerMarket } from "./customers";
import { briefs, catalog, link, simulate, type Graph } from "./engine";

export const saveKey = "orgbattle.foundry.office.v1";
export type Progress = {
  job: number;
  wins: number[];
  skills: string[];
  stages: number[];
  drafts: Record<number, Graph>;
  shipped: Record<number, Graph>;
  markets: Record<number, CustomerMarket>;
  rush: Record<number, boolean>;
};

export function valid(g: Graph) {
  if (
    !g ||
    !Array.isArray(g.nodes) ||
    !Array.isArray(g.edges) ||
    g.nodes.length > 20 ||
    g.edges.length > 40
  )
    return false;
  const ids = new Set<number>();
  let gateways = 0;
  for (const n of g.nodes) {
    if (
      !n ||
      !Number.isSafeInteger(n.id) ||
      n.id <= 0 ||
      ids.has(n.id) ||
      !Object.hasOwn(catalog, n.k) ||
      typeof n.k !== "string" ||
      !Number.isFinite(n.x) ||
      !Number.isFinite(n.y) ||
      n.x < 0 ||
      n.x > 900 ||
      n.y < 0 ||
      n.y > 460 ||
      (n.off !== undefined && typeof n.off !== "boolean")
    )
      return false;
    ids.add(n.id);
    if (n.k === "api") gateways++;
  }
  let rebuilt: Graph = { nodes: g.nodes, edges: [] };
  for (const pair of g.edges) {
    if (!Array.isArray(pair) || pair.length !== 2) return false;
    rebuilt = link(rebuilt, pair[0], pair[1]);
  }
  return gateways <= 1 && rebuilt.edges.length === g.edges.length;
}

export function readProgress(raw: string | null): Progress {
  const result: Progress = {
    job: 0,
    wins: [],
    skills: [],
    stages: [],
    drafts: {},
    shipped: {},
    markets: {},
    rush: {},
  };
  if (!raw) return result;
  const data = JSON.parse(raw);
  if (!Number.isInteger(data?.job) || !briefs[data.job])
    throw Error("Invalid project");
  result.job = data.job;
  for (let i = 0; i < briefs.length; i++) {
    for (const key of ["drafts", "shipped"] as const) {
      const g = data[key][i];
      if (g === undefined) continue;
      if (!valid(g)) throw Error("Invalid workflow");
      result[key][i] = g;
    }
    if (result.shipped[i]) result.markets[i] = readMarket(data.markets?.[i]);
    const won = data.wins?.[i];
    result.wins[i] = result.shipped[i]
      ? Number.isInteger(won) && won >= 1 && won <= 4
        ? won
        : 1
      : 0;
    result.stages[i] = Math.min(3, Math.max(0, result.wins[i] - 1));
    if (data.stages?.[i] === result.wins[i] && result.wins[i] < 4)
      result.stages[i] = result.wins[i];
    result.rush[i] = data.rush?.[i] === true;
  }
  result.skills = Array.isArray(data.skills)
    ? Array.from(
        new Set<string>(
          data.skills.filter(
            (v: unknown) => typeof v === "string" && v.length < 60,
          ),
        ),
      ).slice(0, 40)
    : [
        ...new Set(
          Object.entries(result.shipped).flatMap(
            ([i, g]) => simulate(g, +i).at(-1)!.skills,
          ),
        ),
      ];
  return result;
}

export function loadProgress() {
  try {
    return {
      progress: readProgress(localStorage.getItem(saveKey)),
      available: true,
    };
  } catch {
    return { progress: readProgress(null), available: false };
  }
}
