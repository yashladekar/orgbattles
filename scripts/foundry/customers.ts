import { catalog, simulate, type Graph } from "./engine";
import { serviceFee } from "./service";

export const marketSize = 8;
type DayResult = {
  retained: number;
  switched: number;
  acquired: number;
  trial: boolean;
  trialFromRival: boolean;
  fault: string;
};
export type CustomerMarket = {
  day: number;
  ours: number;
  rival: number;
  receipts: number;
  last?: DayResult;
};
export const openingMarket: CustomerMarket = {
  day: 0,
  ours: 1,
  rival: 1,
  receipts: 0,
};
export function nextDemand(market: CustomerMarket) {
  return Math.min(marketSize, market.ours + 1);
}
export function runMarketDay(
  release: Graph,
  job: number,
  market: CustomerMarket,
): CustomerMarket {
  const demand = nextDemand(market);
  const { customers, passed } = simulate(release, job, true, demand).at(-1)!;
  const retained = customers.slice(0, market.ours).filter((c) => c.ok).length;
  const switched = market.ours - retained;
  const trial = demand > market.ours;
  const acquired = passed - retained;
  const trialFromRival = trial && market.ours + market.rival === marketSize;
  const undecidedChoosingRival = Number(
    trial && !trialFromRival && acquired === 0,
  );
  const wonBack = trialFromRival ? acquired : 0;
  const rival = market.rival + switched + undecidedChoosingRival - wonBack;
  const failure = customers.find((c) => !c.ok);
  const station = release.nodes.find((n) => n.id === failure?.at);
  const fault = failure
    ? (station ? catalog[station.k][0] : "Workflow") + " · " + failure.result
    : "";
  return {
    day: market.day + 1,
    ours: passed,
    rival,
    receipts: market.receipts + passed * serviceFee,
    last: { retained, switched, acquired, trial, trialFromRival, fault },
  };
}
export function readMarket(
  value?: Partial<CustomerMarket> | null,
): CustomerMarket {
  if (
    !value ||
    ![value.day, value.ours, value.rival, value.receipts].every(
      (n) => Number.isSafeInteger(n) && n! >= 0,
    )
  )
    return openingMarket;
  const { day, ours, rival, receipts } = value as CustomerMarket;
  if (ours + rival > marketSize) return openingMarket;
  const last = value.last;
  const validLast =
    last &&
    [last.retained, last.switched, last.acquired].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= marketSize,
    ) &&
    last.acquired <= 1 &&
    last.retained + last.acquired === ours &&
    typeof last.trial === "boolean" &&
    typeof last.trialFromRival === "boolean" &&
    typeof last.fault === "string" &&
    last.fault.length <= 120;
  return { day, ours, rival, receipts, ...(validLast ? { last } : {}) };
}
