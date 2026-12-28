import { it, expect } from "vitest";
import {
  contest,
  attendance,
  count,
  seats,
  merits,
  restoreMarket,
} from "@/studio/market";
import {
  initialProduct,
  operate,
  balance,
  loadProduct,
  practiceRival,
} from "@/studio/products";
import { createHub } from "@/studio/rooms";
const starter = () => operate(initialProduct(), { kind: "launch" }, 0);
it("respects capacity, counts each customer once and mirrors the two guilds", () => {
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const a = practiceRival(i),
          b = practiceRival(j);
        const [x, y] = contest(a, b, r);
        expect(x.votes.length).toBe(attendance(r));
        expect(count(x.votes, "A")).toBe(count(y.votes, "B"));
        expect(count(x.votes, "A")).toBeLessThanOrEqual(seats(a));
        expect(count(x.votes, "B")).toBeLessThanOrEqual(seats(b));
        expect(count(x.votes, "-")).toBe(
          Math.max(0, attendance(r) - seats(a) - seats(b)),
        );
      }
});
it("distinguishes segment priorities and transfers overflow", () => {
  const base = { ids: [0], price: 6, cost: 12 };
  for (const [i, id] of [3, 4, 6, 7].entries())
    expect(merits({ ...base, ids: [0, id] })[i]).toBeGreaterThan(
      merits(base)[i],
    );
  const [cheap] = contest({ ...base, price: 4 }, practiceRival(0), 0);
  const [dear] = contest({ ...base, price: 8 }, practiceRival(0), 0);
  expect(cheap.overflow).toBe(1);
  expect(count(cheap.votes, "A")).toBeGreaterThan(count(dear.votes, "A"));
});
it("balances sales and upkeep, preserves history and resets the fifth round", () => {
  let s = starter();
  for (let i = 0; i < 5; i++) {
    const before = balance(s, 0);
    s = operate(s, { kind: "bid", tier: 0 }, 0);
    expect(balance(s, 0)).toBe(
      before + 4 * count(s.market.last!.votes, "A") - 12,
    );
    expect(loadProduct(JSON.parse(JSON.stringify(s)))).toEqual(s);
  }
  expect(s.market.won + s.market.lost).toBe(16);
  expect(s.month).toBe(5);
  expect(
    restoreMarket({ ...s.market, last: { ...s.market.last!, votes: "oops" } })
      .round,
  ).toBe(0);
});
it("refuses missing, unaffordable or invalid offers", () => {
  for (const s of [initialProduct(), { ...starter(), spent: 300 }])
    expect(() => operate(s, { kind: "bid", tier: 0 }, 0)).toThrow();
  expect(() => operate(starter(), { kind: "bid", tier: -1 }, 0)).toThrow();
});
it("seals prices until two leads commit, supports withdrawal and rejects duplicates", () => {
  const hub = createHub(),
    a = hub({ action: "create", chapter: 0 }),
    b = hub({ action: "join", code: a.rivalCode, role: "Lead" }),
    dev = hub({ action: "join", code: a.code, role: "Developer" });
  const send = (
    token: string,
    productRevision: number,
    operation: Parameters<typeof operate>[1],
  ) => hub({ action: "product", token, productRevision, operation });
  for (const team of [a, b]) send(team.token, 0, { kind: "launch" });
  const bid = { kind: "bid", tier: 0 } as const;
  expect(() => send(dev.token, 1, bid)).toThrow();
  const locked = send(a.token, 1, bid);
  expect(locked.product.month).toBe(0);
  expect(() => send(a.token, 2, { kind: "month" })).toThrow();
  const rival = hub({ action: "read", token: b.token });
  expect(rival.rivalReady).toBe(true);
  expect(rival.bid).toBeUndefined();
  expect(send(a.token, 2, { kind: "withdraw" }).product.month).toBe(0);
  send(a.token, 3, bid);
  const after = send(b.token, 1, { kind: "bid", tier: 2 });
  const mine = hub({ action: "read", token: a.token });
  expect(after.product.market.last?.other.price).toBe(4);
  expect(mine.product.market.last?.other.price).toBe(8);
  expect(after.product.month).toBe(1);
  expect(mine.product.month).toBe(1);
  expect(mine.product.market.won).toBe(after.product.market.lost);
  expect(mine.bid).toBeUndefined();
  expect(() => send(b.token, 1, bid)).toThrow();
});
