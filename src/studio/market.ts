export const groups = ["Budget", "Reliability", "Innovation", "Support"];
export const offsets = [-2, 0, 2] as const;
export type Offer = { ids: number[]; price: number; cost: number };
export type Market = {
  round: number;
  won: number;
  lost: number;
  net: number;
  rivalNet: number;
  last?: Result;
};
export type Result = {
  mine: Offer;
  other: Offer;
  votes: string;
  overflow: number;
  turned: number;
};
export const freshMarket = (): Market => ({
  round: 0,
  won: 0,
  lost: 0,
  net: 0,
  rivalNet: 0,
});
export function restoreMarket(m?: Market): Market {
  if (
    !m ||
    ![m.round, m.won, m.lost, m.net, m.rivalNet].every(
      (x) => Number.isSafeInteger(x) && Math.abs(x) <= 1e9,
    ) ||
    Math.min(m.round, m.won, m.lost) < 0
  )
    return freshMarket();
  const v = m.last;
  const valid = (o: Offer) =>
    o &&
    Array.isArray(o.ids) &&
    o.ids.length > 0 &&
    o.ids.length <= 8 &&
    o.ids[0] < 3 &&
    o.ids.every((i) => Number.isInteger(i) && i >= 0 && i <= 7) &&
    Number.isInteger(o.price) &&
    Number.isInteger(o.cost);
  if (
    v &&
    (!valid(v.mine) ||
      !valid(v.other) ||
      typeof v.votes !== "string" ||
      !/^[AB-]{1,32}$/.test(v.votes) ||
      !Number.isInteger(v.overflow) ||
      !Number.isInteger(v.turned))
  )
    return freshMarket();
  return m;
}
export function attendance(round: number) {
  return [16, 22, 14, 26][round % 4];
}
export function segment(i: number, round: number) {
  return i % 3 === 0 ? round % 4 : (Math.floor(i / 3) * 2 + (i % 3) - 1) % 4;
}
export const seats = (o: Offer) => (o.ids.includes(4) ? 20 : 10);
export function merits(o: Offer) {
  const has = (id: number) => Number(o.ids.includes(id));
  // Purchasers compare the quote with their category's typical price.
  const premium = o.price - [6, 9, 14][o.ids[0]];
  const ratings = [
    -3 * premium,
    6 * has(4) + 2 * has(2),
    5 * has(5) + 5 * has(6) + 2 * has(1),
    7 * has(7) + 2 * has(0),
  ];
  return ratings.map(
    (v, i) => v + has(3) * 2 + has(6) + (i === 0 ? 0 : -premium),
  );
}
export function contest(a: Offer, b: Offer, round: number): [Result, Result] {
  const score = [merits(a), merits(b)],
    free = [seats(a), seats(b)],
    overflow = [0, 0];
  let votes = "";
  const counters = [0, 0, 0, 0];
  for (let i = 0; i < attendance(round); i++) {
    const g = segment(i, round);
    const k = counters[g]++;
    // Symmetric preference pairs within each segment. Alternate exact ties.
    const bias = (k % 2 === 0 ? 1 : -1) * [1, 3, 5, 7][Math.floor(k / 2) % 4];
    const delta = score[0][g] - score[1][g] + bias;
    let side = delta === 0 ? (i + round) % 2 : delta > 0 ? 0 : 1;
    if (!free[side]) {
      overflow[side]++;
      side = 1 - side;
    }
    if (!free[side]) votes += "-";
    else {
      votes += side ? "B" : "A";
      free[side]--;
    }
  }
  return [
    { mine: a, other: b, votes, overflow: overflow[0], turned: overflow[1] },
    {
      mine: b,
      other: a,
      votes: votes.replace(/[AB]/g, (c) => (c === "A" ? "B" : "A")),
      overflow: overflow[1],
      turned: overflow[0],
    },
  ];
}
export const count = (v: string, c: string) => v.split(c).length - 1;
export function tally(m: Market, last: Result): Market {
  const w = count(last.votes, "A"),
    l = count(last.votes, "B"),
    resume = m.round % 4 !== 0;
  return {
    round: m.round + 1,
    won: (resume ? m.won : 0) + w,
    lost: (resume ? m.lost : 0) + l,
    net: (resume ? m.net : 0) + w * last.mine.price - last.mine.cost,
    rivalNet:
      (resume ? m.rivalNet : 0) + l * last.other.price - last.other.cost,
    last,
  };
}
