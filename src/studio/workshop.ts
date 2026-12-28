import { initialProduct } from "./products";
import type { Block, Plan, Check, Frame, StudioSave } from "@/types/studio";

export const briefs = [
  {
    name: "Campus festival",
    client: "Mira · Student council",
    story:
      "Two clubs sold A12 to different fans. Can you guarantee one ticket per seat without blocking other sales?",
    cap: 900,
    tests: 2,
    target: 90,
    days: 8,
    wave: [2, 3, 4, 2, 1, 0],
  },
  {
    name: "Arena opening",
    client: "Ishan · Box office",
    story:
      "The festival referred us. Our customers walk away from checkout or retry after losing a receipt. Keep their bookings intact.",
    cap: 1450,
    tests: 4,
    target: 95,
    days: 10,
    wave: [3, 6, 9, 7, 3, 1, 0],
  },
  {
    name: "National tour",
    client: "Neha · Tour operations",
    story:
      "All three venues open together. Check guest passes before issuing tickets and keep queues moving through the launch rush.",
    cap: 2050,
    tests: 5,
    target: 98,
    days: 12,
    wave: [4, 9, 13, 15, 12, 7, 2, 0],
  },
];
export const blocks: Record<Block, [string, string, number]> = {
  inspect: [
    "Look up seat",
    "Read availability. Another fan can still buy before you finish.",
    20,
  ],
  hold: [
    "Reserve",
    "Claim a free seat for one buyer until checkout. Abandoned holds can expire.",
    65,
  ],
  write: [
    "Issue ticket",
    "Print a ticket using the previous decision. Does not recheck the seat.",
    30,
  ],
  atomic: [
    "Claim & issue",
    "Check availability and issue in one indivisible action. Costs more.",
    175,
  ],
  release: [
    "Clear expired",
    "Release stale holds before checking the seat.",
    35,
  ],
  receipt: [
    "Find receipt",
    "On a repeated order, return the existing ticket before doing more work.",
    60,
  ],
  verify: [
    "Validate pass",
    "Stop visitors without a valid pass before making changes.",
    65,
  ],
};
export const starter = (chapter: number): Plan => ({
  steps: ["inspect", "write"],
  apps: 1,
  cache: false,
  queue: 0,
  hire: "solo",
  fee: briefs[chapter].cap - 100,
  days: briefs[chapter].days,
});
export function decodePlan(value: unknown, ch: number): Plan | null {
  if (
    !value ||
    typeof value !== "object" ||
    !Number.isInteger(ch) ||
    !briefs[ch]
  )
    return null;
  const { steps, apps, cache, queue, hire, fee, days } = value as Plan;
  if (
    !Array.isArray(steps) ||
    steps.length > 7 ||
    !steps.every((k) => typeof k === "string" && Object.hasOwn(blocks, k)) ||
    new Set(steps).size !== steps.length ||
    ![1, 2, 3, 4].includes(apps) ||
    typeof cache !== "boolean" ||
    ![0, 4, 8, 12].includes(queue) ||
    !["solo", "qa", "ops"].includes(hire) ||
    !Number.isInteger(fee) ||
    fee < 300 ||
    fee > briefs[ch].cap ||
    fee % 50 ||
    !Number.isInteger(days) ||
    days < 3 ||
    days > briefs[ch].days
  )
    return null;
  return { steps: [...steps], apps, cache, queue, hire, fee, days };
}
export const cases = [
  "Two fans · A12",
  "Separate seats",
  "Expired reservation",
  "Lost reply",
  "Invalid guest pass",
];
// Lockstep scheduling reproduces a read/read/write/write interleaving.
// The retry case instead runs a second request after the first response is lost.
export function runCase(plan: Plan, index: number): Check {
  const frames: Frame[] = [],
    claims: string[] = [],
    locks = new Map<string, string>();
  if (index === 2) locks.set("A12", "expired");
  const actor = (name: string, seat: string) => ({
    name,
    seat,
    stopped: false,
    received: false,
  });
  const people = [
    actor("Asha", "A12"),
    actor(index === 3 ? "Asha" : "Dev", index === 1 ? "B07" : "A12"),
  ];
  function log(
    event: string,
    detail: string,
    position = -1,
    fault = false,
    lane = -1,
    outcome: Frame["outcome"] = "waiting",
  ) {
    frames.push({
      lane,
      outcome,
      holds: Object.fromEntries(locks),
      event,
      detail,
      position,
      claims: [...claims],
      fault,
    });
  }
  log(
    cases[index],
    [
      "Two buyers arrive together.",
      "Two seats should both sell.",
      "An old hold on A12 has expired.",
      "Asha will retry the same order after a lost reply.",
      "Asha has an invalid pass. Dev has a valid one.",
    ][index],
  );
  function step(p: (typeof people)[number], key: Block, i: number) {
    if (p.stopped) return;
    const { seat, name } = p,
      tag = seat + " · " + name;
    const sold = claims.some((x) => x.startsWith(seat)),
      owner = locks.get(seat);
    const unavailable = sold || !!(owner && owner !== name);
    let detail = "";
    if (key === "verify" && index === 4 && name === "Asha") {
      p.stopped = true;
      detail = "Invalid pass rejected.";
    } else if (key === "verify") detail = "Pass accepted.";
    else if (key === "receipt" && claims.includes(tag)) {
      p.received = true;
      p.stopped = true;
      detail = "Existing receipt returned. No new sale.";
    } else if (key === "receipt") detail = "No earlier receipt.";
    else if (key === "release") {
      if (owner === "expired") locks.delete(seat);
      detail =
        owner === "expired" ? "Expired hold released." : "No expired hold.";
    } else if (key !== "write" && unavailable) {
      p.stopped = true;
      detail =
        owner === "expired"
          ? "Stale hold blocks checkout."
          : "Already claimed. Order stopped.";
    } else if (key === "inspect") detail = "Looks free. No reservation made.";
    else if (key === "hold") {
      locks.set(seat, name);
      detail = "Reserved for " + name + ".";
    } else {
      locks.delete(seat);
      claims.push(tag);
      p.stopped = true;
      p.received = true;
      detail = sold
        ? "Duplicate confirmation!"
        : index === 4 && name === "Asha"
          ? "Invalid pass received a ticket!"
          : "Confirmed " + seat + ".";
    }
    log(
      name + " · " + blocks[key][0],
      detail,
      i,
      detail.includes("!"),
      people.indexOf(p),
      p.received
        ? key === "receipt"
          ? "receipt"
          : "ticket"
        : p.stopped
          ? "stopped"
          : "waiting",
    );
  }
  if (index === 3) {
    for (const p of people) plan.steps.forEach((key, i) => step(p, key, i));
  } else plan.steps.forEach((key, i) => people.forEach((p) => step(p, key, i)));
  const pass = [
    claims.length === 1,
    claims.length === 2 && claims.includes("B07 · Dev"),
    claims.length === 1,
    claims.length === 1 && people.every((p) => p.received),
    claims.length === 1 && claims[0] === "A12 · Dev",
  ][index];
  const why = pass
    ? [
        "One seat, one valid ticket.",
        "Both seats sold independently.",
        "The abandoned seat sold again.",
        "A retry returned the same ticket.",
        "Only the eligible fan got a ticket.",
      ][index]
    : [
        "The seat must sell exactly once. Separate reads can both see it free.",
        "Allow two independent buyers to succeed.",
        "Clear abandoned holds before assigning seats.",
        "Recover the original receipt before rejecting or repeating an order.",
        "Validate eligibility before reserving or issuing.",
      ][index];
  log(pass ? "Verified" : "Investigate", why, -1, !pass);
  return { title: cases[index], pass, why, frames };
}
export function evaluate(p: Plan, ch: number) {
  const b = briefs[ch],
    checks = cases.slice(0, b.tests).map((_, i) => runCase(p, i));
  const capacity = Math.min(p.apps * 4, p.cache ? 16 : 6);
  let backlog = 0,
    lost = 0,
    total = 0;
  const waves = b.wave.map((incoming, i) => {
    total += incoming;
    const served = Math.min(capacity, incoming + backlog);
    const waiting = incoming + backlog - served;
    backlog = Math.min(i === b.wave.length - 1 ? 0 : p.queue, waiting);
    const drop = waiting - backlog;
    lost += drop;
    return { incoming, served, backlog, drop };
  });
  const happy = Math.round((100 * (total - lost)) / total);
  const dev = p.steps.length + 1,
    ops = p.apps + Number(p.cache) + Number(p.queue > 0),
    qa = b.tests;
  const days =
    p.hire === "ops"
      ? Math.max(dev, ops) + qa
      : p.hire === "qa"
        ? Math.max(dev + ops, qa) + 1
        : dev + ops + qa;
  const cost =
    90 +
    p.apps * 80 +
    Number(p.cache) * 140 +
    p.queue * 8 +
    (p.hire === "solo" ? 0 : 185) +
    p.steps.reduce((n, k) => n + blocks[k][2], 0);
  const profit = p.fee - cost;
  const failures = checks.filter((x) => !x.pass).map((x) => x.title);
  if (happy < b.target) failures.push("Capacity below target");
  if (days > p.days) failures.push("Delivery after promise");
  if (profit < 0) failures.push("Quote below cost");
  const ok = failures.length === 0;
  const points = [
    Math.min(15, Math.round((30 * (b.cap - p.fee)) / b.cap)),
    Math.round(15 * (1 - cost / b.cap)),
    Math.round(15 * (1 - days / (b.days * 2))),
    Math.round((15 * checks.filter((x) => x.pass).length) / checks.length),
    Math.round(15 * Math.min(1, days / p.days)),
    Math.round(happy / 4),
  ].map((n) => Math.max(0, n));
  const score = ok ? points.reduce((a, v) => a + v, 0) : 0;
  return {
    checks,
    capacity,
    waves,
    lost,
    happy,
    cost,
    profit,
    days,
    failures,
    ok,
    points,
    score,
    dev,
    ops,
    qa,
  };
}
export function blankSave(): StudioSave {
  return {
    drafts: briefs.map((_, i) => starter(i)),
    portfolio: [],
    templates: [],
    product: initialProduct(),
  };
}
export function deliver(book: StudioSave, ch: number, p: Plan): StudioSave {
  if (book.portfolio.length !== ch || !decodePlan(p, ch) || !evaluate(p, ch).ok)
    return book;
  const drafts = [...book.drafts];
  if (ch < briefs.length - 1)
    drafts[ch + 1] = {
      ...p,
      fee: starter(ch + 1).fee,
      days: briefs[ch + 1].days,
    };
  return {
    ...book,
    drafts,
    portfolio: [...book.portfolio, { chapter: ch, plan: p }],
  };
}
