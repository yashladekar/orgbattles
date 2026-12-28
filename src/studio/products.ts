import {
  freshMarket,
  restoreMarket,
  contest,
  count,
  tally,
  offsets,
  type Offer,
  type Market,
  type Result,
} from "./market";
export const parts = [
  {
    name: "Booking app",
    icon: "▣",
    cost: 120,
    care: 12,
    benefit: "8 venues · $6 each",
  },
  {
    name: "Team wiki",
    icon: "▤",
    cost: 150,
    care: 16,
    benefit: "6 teams · $9 each",
  },
  {
    name: "Storefront",
    icon: "▥",
    cost: 200,
    care: 22,
    benefit: "5 shops · $14 each",
  },
  {
    name: "Discovery",
    icon: "◎",
    cost: 90,
    care: 19,
    benefit: "+5 potential clients",
  },
  {
    name: "Extra server",
    icon: "▦",
    cost: 80,
    care: 15,
    benefit: "+10 client capacity",
  },
  {
    name: "Auto reports",
    icon: "↗",
    cost: 145,
    care: 24,
    benefit: "+$4 per client",
  },
  {
    name: "Mobile app",
    icon: "◈",
    cost: 230,
    care: 35,
    benefit: "+8 potential clients",
  },
  {
    name: "Help desk",
    icon: "☏",
    cost: 115,
    care: 12,
    benefit: "Keep 4 clients in slow seasons",
  },
];
export type Product = {
  market: Market;
  revision: number;
  month: number;
  draft: number[];
  live: number[];
  owned: number[];
  spent: number;
  revenue: number;
  upkeep: number;
  last: string;
};
export type Operation =
  | { kind: "bid"; tier: number }
  | { kind: "withdraw" }
  | { kind: "toggle"; id: number }
  | { kind: "reset" | "launch" | "month" };
export function initialProduct(): Product {
  return {
    market: freshMarket(),
    revision: 0,
    month: 0,
    draft: [0],
    live: [],
    owned: [],
    spent: 0,
    revenue: 0,
    upkeep: 0,
    last: "",
  };
}
export function loadProduct(raw?: Product): Product {
  const safe = initialProduct();
  if (!raw) return safe;
  for (const k of ["revision", "month", "spent", "revenue", "upkeep"] as const)
    if (!Number.isSafeInteger(raw[k]) || raw[k] < 0 || raw[k] > 1e10)
      return safe;
  for (const k of ["draft", "live", "owned"] as const) {
    const a = raw[k];
    if (
      !Array.isArray(a) ||
      a.length > parts.length ||
      new Set(a).size !== a.length ||
      !a.every((i) => Number.isInteger(i) && parts[i])
    )
      return safe;
    if (
      k !== "owned" &&
      a.length &&
      (a[0] > 2 || a.slice(1).some((i) => i < 3))
    )
      return safe;
  }
  if (
    !raw.draft.length ||
    !raw.live.every((i) => raw.owned.includes(i)) ||
    typeof raw.last !== "string"
  )
    return safe;
  return {
    ...raw,
    market: restoreMarket(raw.market),
    last: raw.last.slice(0, 130),
  };
}
export function balance(s: Product, profit: number) {
  return 300 + profit + s.revenue - s.spent - s.upkeep;
}
export function forecast(s: Product) {
  const ids = s.draft,
    core = ids[0];
  const sum = (items: number[], k: "cost" | "care") =>
    items.reduce((n, i) => n + parts[i][k], 0);
  const build = sum(
    ids.filter((i) => !s.owned.includes(i)),
    "cost",
  );
  const care = sum(ids, "care"),
    season = s.month % 4;
  const demand =
    [8, 6, 5][core] +
    Math.min(8, s.month) +
    (ids.includes(3) ? 5 : 0) +
    (ids.includes(6) ? 8 : 0) +
    [0, 5, -4, 2][season] +
    (season === 2 && ids.includes(7) ? 4 : 0);
  const capacity = 10 + (ids.includes(4) ? 10 : 0),
    clients = Math.min(capacity, demand);
  const price = [6, 9, 14][core] + (ids.includes(5) ? 4 : 0);
  const revenue = clients * price;
  return {
    build,
    care,
    demand,
    capacity,
    clients,
    price,
    revenue,
    season: ["Launch season", "Festival", "Slow season", "Recovery"][season],
    changed: ids.join() !== s.live.join(),
  };
}
export function operate(s: Product, op: Operation, profit: number): Product {
  const next = { ...s, revision: s.revision + 1 };
  const f = forecast(s),
    cash = balance(s, profit);
  if (op?.kind === "bid") {
    const rival = practiceRival(s.market.round);
    return settle(
      s,
      contest(makeOffer(s, op.tier, profit), rival, s.market.round)[0],
    );
  }
  if (op?.kind === "toggle") {
    const i = op.id;
    if (!Number.isInteger(i) || !parts[i]) throw Error("Unknown part.");
    const extras = new Set(s.draft.slice(1));
    if (i >= 3) {
      if (extras.has(i)) extras.delete(i);
      else extras.add(i);
    }
    next.draft = [i < 3 ? i : s.draft[0], ...Array.from(extras).sort()];
  } else if (op?.kind === "reset")
    next.draft = s.live.length ? [...s.live] : [0];
  else if (op?.kind === "launch") {
    if (!f.changed || cash < f.build + f.care)
      throw Error("Cover construction and one month of upkeep first.");
    next.spent += f.build;
    next.owned = [...new Set([...s.owned, ...s.draft])];
    next.live = [...s.draft];
    next.last =
      parts[s.draft[0]].name + " launched · $" + f.build + " build paid";
  } else if (op?.kind === "month") {
    if (f.changed || cash < f.care)
      throw Error("Launch your changes or lower upkeep first.");
    next.month++;
    next.revenue += f.revenue;
    next.upkeep += f.care;
    next.last =
      "Month " +
      next.month +
      " · " +
      f.clients +
      " clients paid $" +
      f.revenue +
      " · $" +
      f.care +
      " upkeep paid";
  } else throw Error("Unknown product action.");
  return next;
}

export function makeOffer(s: Product, tier: number, profit: number): Offer {
  const f = forecast(s);
  if (f.changed || !s.live.length)
    throw Error("Deploy your product before entering the market.");
  if (!Number.isInteger(tier) || tier < 0 || tier > 2)
    throw Error("Choose a valid price.");
  if (balance(s, profit) < f.care)
    throw Error("Lower your upkeep or deliver a client project.");
  return { ids: [...s.live], price: f.price + offsets[tier], cost: f.care };
}
export function practiceRival(round: number): Offer {
  const ids = [
    [0, 3],
    [2, 4],
    [1, 5],
    [0, 4, 7],
  ][round % 4];
  return {
    ids,
    price: [6, 16, 11, 6][round % 4],
    cost: ids.reduce((n, i) => n + parts[i].care, 0),
  };
}
export function settle(s: Product, last: Result): Product {
  const sold = count(last.votes, "A"),
    sales = last.mine.price * sold;
  return {
    ...s,
    market: tally(s.market, last),
    month: s.month + 1,
    revision: s.revision + 1,
    revenue: s.revenue + sales,
    upkeep: s.upkeep + last.mine.cost,
    last:
      "Market · " +
      sold +
      " clients paid $" +
      sales +
      " · $" +
      last.mine.cost +
      " upkeep paid",
  };
}
