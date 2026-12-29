import { expect, it } from "vitest";
import { layout } from "../../scripts/foundry/engine";
import {
  nextDemand,
  openingMarket,
  runMarketDay,
  readMarket,
} from "../../scripts/foundry/customers";
import { readProgress } from "../../scripts/foundry/progress";

const shop = layout(["api", "cache", "search", "rank", "reply"]);
const queued = layout(["api", "queue", "cache", "search", "rank", "reply"]);
it("growing traffic exposes the search bottleneck and a queued release wins the market back", () => {
  let market = runMarketDay(shop, 2, openingMarket);
  expect(market).toMatchObject({ ours: 2, rival: 1, receipts: 20 });
  expect(nextDemand(market)).toBe(3);
  market = runMarketDay(shop, 2, market);
  expect(market).toMatchObject({
    ours: 2,
    rival: 2,
    last: { acquired: 0, switched: 0, fault: "Search · Overloaded" },
  });
  for (let i = 0; i < 6; i++) market = runMarketDay(queued, 2, market);
  expect(market).toMatchObject({
    ours: 8,
    rival: 0,
    last: { trialFromRival: true, acquired: 1 },
  });
  market = runMarketDay(shop, 2, market);
  expect(market).toMatchObject({
    ours: 2,
    rival: 6,
    last: { trial: false, switched: 6 },
  });
  const lost = runMarketDay(layout([]), 2, market);
  expect(lost).toMatchObject({ ours: 0, rival: 8 });
  const recovered = runMarketDay(queued, 2, lost);
  expect(recovered).toMatchObject({ ours: 1, rival: 7 });
});
it("restores open market days and leaves older releases ready for day one", () => {
  const old = { job: 2, shipped: { 2: shop }, drafts: { 2: queued } };
  expect(readProgress(JSON.stringify(old)).markets[2]).toEqual(openingMarket);
  const day = runMarketDay(shop, 2, openingMarket);
  expect(
    readProgress(JSON.stringify({ ...old, markets: { 2: day } })).markets[2],
  ).toEqual(day);
  expect(readMarket({ ...day, ours: 8, rival: 1 })).toEqual(openingMarket);
});
