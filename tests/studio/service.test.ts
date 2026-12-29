import { expect, it } from "vitest";
import { layout } from "../../scripts/foundry/engine";
import { service, portfolio } from "../../scripts/foundry/service";
import { inspect } from "../../scripts/foundry/career";
const shop = layout(["api", "cache", "search", "rank", "reply"]);
const fixed = layout(["api", "queue", "cache", "search", "rank", "reply"]);
it("traces a peak outage on a shippable search design", () => {
  expect(inspect(shop, 2, 0, false).ok).toBe(true);
  const a = service(shop, 2);
  expect(a.issue).toMatchObject({ result: "Overloaded", station: "Search" });
  expect(a.satisfaction).toBeLessThan(100);
  expect(a.revenue + a.lost).toBe(80);
});
it("only replacing a release restores the office figures", () => {
  const live = { 2: shop };
  const before = portfolio(live);
  expect(service(fixed, 2)).toMatchObject({
    satisfaction: 100,
    lost: 0,
    issue: undefined,
  });
  expect(portfolio(live)).toEqual(before);
  const after = portfolio({ 2: fixed });
  expect(after.revenue).toBeGreaterThan(before.revenue);
  expect(after.reputation).toBe(100);
  expect(before.reputation).toBe(0);
});
it("counts healthy clients once and handles an empty portfolio", () => {
  expect(portfolio({}).reputation).toBeNull();
  expect(
    portfolio({
      2: shop,
      0: layout([
        "api",
        "queue",
        "worker",
        "auth",
        "receipt",
        "lock",
        "pay",
        "db",
        "reply",
      ]),
    }).reputation,
  ).toBe(50);
});
