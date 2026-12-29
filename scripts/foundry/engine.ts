export const catalog = {
  api: ["Gateway", 40, 4, "Accept a wave of customer requests."],
  auth: ["Identity", 60, 5, "Verify each customer’s identity."],
  gate: ["Permission", 45, 3, "Require a verified identity. Turn away guests."],
  lock: [
    "Seat lock",
    65,
    5,
    "Reserve one seat per verified buyer. Reject competing claims.",
  ],
  db: [
    "Database",
    100,
    12,
    "Persist the request. Repeated writes create separate records.",
  ],
  receipt: [
    "Receipt",
    55,
    4,
    "Return the previous confirmation on a retry. Place before writes.",
  ],
  queue: ["Queue", 55, 6, "Hold up to 8 requests and release one per tick."],
  worker: [
    "Worker",
    60,
    8,
    "Acknowledge a queued job so it can finish after the customer leaves.",
  ],
  timer: [
    "Timer",
    35,
    3,
    "Wait two extra ticks before dispatching the request.",
  ],
  notify: [
    "Notify",
    45,
    4,
    "Send an alert with the current results, message or confirmation.",
  ],
  search: ["Search", 70, 8, "Find matching items in the demo inventory."],
  rank: ["Ranking", 60, 7, "Move the highest-rated search result to the top."],
  cache: [
    "Cache",
    50,
    5,
    "Remember search results by query after the first response.",
  ],
  pay: ["Checkout", 90, 9, "Charge a verified customer once per order."],
  file: ["File store", 80, 10, "Save the attachment in its current form."],
  encrypt: [
    "Encryption",
    70,
    6,
    "Mark the payload protected before storing or sending.",
  ],
  translate: [
    "Translate",
    85,
    9,
    "Translate the message into its recipient’s language.",
  ],
  analytics: [
    "Analytics",
    45,
    5,
    "Record each visit and the current action for a report.",
  ],
  split: [
    "Balancer",
    80,
    9,
    "Send traffic alternately through two connected outputs.",
  ],
  reply: [
    "Response",
    25,
    2,
    "Return the outcome to the customer and close their request.",
  ],
} as const;
export type Kind = keyof typeof catalog;
export type Part = { id: number; k: Kind; x: number; y: number; off?: boolean };
export type Graph = { nodes: Part[]; edges: [number, number][] };
export const briefs = [
  [
    "Festival tickets",
    "Two buyers want A12. Confirm one sale and reject the duplicate before writing it.",
    "Use Identity and Seat lock before Database. Finish with Response.",
  ],
  [
    "Team messages",
    "Deliver each member’s private message in the recipient’s language. Block guests.",
    "Check Identity and Permission, then Translate and protect the message before Notify. Finish with Response.",
  ],
  [
    "Shop search",
    "Help shoppers find the best-rated item and answer repeated queries quickly.",
    "Place Cache before Search and Ranking. End at Response.",
  ],
  [
    "File delivery",
    "Store protected attachments and alert the owner. Keep guests out.",
    "Start with Identity and Permission. Encrypt before File store, then Notify and respond.",
  ],
];
export const starterKinds: Kind[][] = [
  ["api", "auth", "db", "notify", "reply"],
  ["api", "auth", "gate", "encrypt", "notify", "reply"],
  ["api", "search", "rank", "reply"],
  ["api", "auth", "gate", "file", "notify", "reply"],
];
export function layout(kinds: Kind[]): Graph {
  const width = Math.min(5, Math.max(3, Math.ceil(kinds.length / 2)));
  return {
    nodes: kinds.map((k, i) => ({
      id: i + 1,
      k,
      x: 90 + ((i < width ? i : width - 1 - (i % width)) * 720) / (width - 1),
      y: i < width ? 121 : 337,
    })),
    edges: kinds.slice(1).map((_, i) => [i + 1, i + 2]),
  };
}
export function cost(g: Graph) {
  return g.nodes.reduce(
    (s, n) => ({
      build: s.build + catalog[n.k][1],
      care: s.care + catalog[n.k][2],
    }),
    { build: 0, care: 0 },
  );
}
export function link(g: Graph, a: number, b: number): Graph {
  const from = g.nodes.find((n) => n.id === a),
    to = g.nodes.find((n) => n.id === b);
  if (!from || !to || a === b || from.k === "reply" || to.k === "api")
    throw Error("Connect a processing output to a different input.");
  if (g.edges.some((e) => e[0] === a && e[1] === b)) return g;
  const edges = g.edges.filter((e) => e[0] !== a || from.k === "split");
  if (edges.filter((e) => e[0] === a).length >= 2)
    throw Error("Both outputs are full. Select a wire to remove it.");
  const seen = new Set([b]);
  for (let i = 0; i < g.nodes.length; i++)
    for (const [u, v] of edges) if (seen.has(u)) seen.add(v);
  if (seen.has(a))
    throw Error(
      "That would create a loop. Route the response to a different input.",
    );
  return { ...g, edges: [...edges, [a, b]] };
}
export function chain(g: Graph, a: number, b: number) {
  const list: Kind[] = [];
  let at = a;
  for (let i = 0; i < g.nodes.length; i++) {
    const part = g.nodes.find((n) => n.id === at);
    if (!part || ["api", "reply", "split"].includes(part.k)) break;
    list.push(part.k);
    if (at === b) return list;
    at = g.edges.find((e) => e[0] === at)?.[1] ?? -1;
  }
  throw Error(
    "Choose a downstream component on the same path. Leave out Gateway, Response and Balancer.",
  );
}
export function insert(
  g: Graph,
  ks: Kind[],
  x: number,
  y: number,
  edge?: [number, number],
) {
  if (!ks.length || g.nodes.length + ks.length > 20)
    throw Error("The workbench holds 20 components.");
  if (ks.includes("api") && g.nodes.some((n) => n.k === "api"))
    throw Error("This board already has a gateway.");
  let out: Graph = {
    nodes: [...g.nodes],
    edges: g.edges.filter((e) => !edge || e[0] !== edge[0] || e[1] !== edge[1]),
  };
  let prev = edge?.[0];
  for (const k of ks) {
    const id = Math.max(0, ...out.nodes.map((n) => n.id)) + 1;
    const options = [
      { x: Math.max(72, Math.min(x, 828)), y: Math.max(62, Math.min(y, 394)) },
    ];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++)
        options.push({ x: 77 + 149 * i, y: 62 + j * 110 });
    const pos = options
      .sort(
        (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
      )
      .find((p) =>
        out.nodes.every(
          (n) => Math.abs(n.x - p.x) >= 136 || Math.abs(n.y - p.y) >= 103,
        ),
      );
    if (!pos) throw Error("Make space by moving existing nodes.");
    out.nodes.push({ id, k, ...pos });
    if (prev !== undefined) out = link(out, prev, id);
    prev = id;
  }
  if (edge) out = link(out, prev!, edge[1]);
  return out;
}
export function remove(g: Graph, id: number) {
  const before = g.edges.filter((e) => e[1] === id),
    after = g.edges.filter((e) => e[0] === id);
  let out = {
    nodes: g.nodes.filter((n) => n.id !== id),
    edges: g.edges.filter((e) => !e.includes(id)),
  };
  if (after.length === 1)
    for (const [u] of before) out = link(out, u, after[0][1]);
  return out;
}
const inventory = [
  { query: "pens", name: "Felt tip", rating: 4.1 },
  { query: "pens", name: "Gel pen", rating: 4.8 },
  { query: "pens", name: "Ballpoint", rating: 4.4 },
  { query: "bags", name: "Tote", rating: 4.2 },
  { query: "bags", name: "Satchel", rating: 4.5 },
  { query: "bags", name: "Daypack", rating: 4.9 },
];
type Request = {
  matches: typeof inventory;
  id: number;
  name: string;
  key: string;
  guest: boolean;
  at: number;
  from: number;
  due: number;
  born: number;
  flags: Set<string>;
  result: string;
  done: boolean;
  ok?: boolean;
  changeMet?: boolean;
};
export type Event = {
  id: number;
  at: number;
  from: number;
  msg: string;
  bad: boolean;
};
export type Frame = {
  events: Event[];
  customers: {
    name: string;
    key: string;
    result: string;
    at: number;
    done: boolean;
    ok?: boolean;
    changeMet?: boolean;
  }[];
  sales: number;

  alerts: number;
  writes: string[];
  skills: string[];
  hits: number;
  visits: number;
  passed: number;
  errors: number;
};
export function simulate(
  g: Graph,
  job: number,
  rush = false,
  demand = rush ? 8 : 4,
) {
  const gate = g.nodes.find((n) => n.k === "api")?.id ?? -1;
  const names = ["Asha", "Dev", "Mira", "Noor", "Kian", "Zoya", "Arun", "Riya"];
  const requests: Request[] = names.slice(0, demand).map((name, id) => ({
    id,
    name: job === 0 && id === 7 ? "Asha" : name,
    key:
      job === 0
        ? ["A12", "A12", "B07", "C03", "C03", "D02", "E05", "A12"][id]
        : job === 2
          ? ["pens", "bags"][id % 2]
          : job === 1
            ? "Chat " + (id + 1)
            : "File " + (id + 1),
    guest: (job === 1 || job === 3) && id % 4 === 2,
    at: gate,
    from: -1,
    born: job === 0 && id === 7 ? 20 : rush ? 0 : Math.floor(id / 2) * 3,
    due: job === 0 && id === 7 ? 20 : rush ? 0 : Math.floor(id / 2) * 3,
    matches: [],
    flags: new Set(),
    result: "Arriving",
    done: false,
  }));
  const frames: Frame[] = [],
    writes: string[] = [],
    locks = new Map<string, string>(),
    cache = new Map<string, typeof inventory>(),
    skills = new Set<string>(),
    paid = new Set<string>(),
    saved = new Set<string>(),
    turns = new Map<number, number>();
  let alerts = 0,
    hits = 0,
    visits = 0,
    passed = 0,
    errors = 0;
  for (let tick = 0; tick < 100; tick++) {
    const events: Event[] = [],
      used = new Map<number, number>();
    for (const q of requests) {
      if (q.done || tick < q.due) continue;
      const n = g.nodes.find((x) => x.id === q.at),
        f = q.flags,
        has = (key: string) => f.has(key);
      const note = (msg: string, bad = false) => {
        events.push({ at: q.at, from: q.from, id: q.id, msg, bad });
        q.result = msg;
      };
      const finish = (ok: boolean, msg: string) => {
        note(msg, !ok);
        q.done = true;
        q.ok = ok;
        q.changeMet =
          ok &&
          [
            msg === "Delivered"
              ? has("paidLocked") && !has("earlyCharge")
              : !has("charged"),
            q.guest ? !has("written") : has("audit") && !has("repeatWrite"),
            has("tracked") && !has("repeatVisit"),
            q.guest ? !has("written") : has("audit") && !has("repeatWrite"),
          ][job];
        if (ok) passed++;
        else errors++;
      };
      if (!has("processed") && tick - q.born > 12 + (q.id % 3) * 2) {
        finish(false, "Timed out");
        continue;
      }
      if (!n) {
        finish(false, "Add a gateway");
        continue;
      }
      if (n.off) {
        finish(false, catalog[n.k][0] + " offline");
        continue;
      }
      const visitsHere = used.get(q.at) ?? 0;
      used.set(q.at, visitsHere + 1);
      if (n.k === "queue" && visitsHere > 0) {
        note("Waiting in queue");
        q.from = q.at;
        continue;
      }
      if (n.k === "search" && has("hit")) used.set(q.at, visitsHere);
      else if (
        ["db", "file", "pay", "search"].includes(n.k) &&
        visitsHere >= 2
      ) {
        finish(false, "Overloaded");
        continue;
      }
      const outgoing = g.edges.filter((e) => e[0] === q.at).map((e) => e[1]);
      let next: number | undefined = outgoing[0],
        delay = 1;
      const order = q.name + "/" + q.key;
      switch (n.k) {
        case "api":
          note("Request received");
          break;
        case "auth":
          f.add("identified");
          note(q.guest ? "Guest detected" : "Identity verified");
          break;
        case "gate":
          if (!has("identified")) {
            finish(false, "Identity missing");
            break;
          }
          skills.add("Access control");
          if (q.guest) {
            finish(
              !has("leaked"),
              has("leaked") ? "Guest data exposed" : "Guest blocked",
            );
            break;
          }
          f.add("allowed");
          note("Member admitted");
          break;
        case "lock":
          if (!has("identified")) {
            finish(false, "Identify buyer first");
            break;
          }
          if (locks.has(q.key)) {
            finish(
              job === 0 &&
                locks.get(q.key) !== q.name &&
                !has("written") &&
                !paid.has(order),
              locks.get(q.key) === q.name
                ? "Retry needs receipt"
                : "Seat unavailable",
            );
            break;
          }
          locks.set(q.key, q.name);
          f.add("locked");
          note(q.key + " reserved");
          break;
        case "db": {
          const duplicate = writes.includes(q.key);
          writes.push(q.key);
          saved.add(order);
          if (has("written")) f.add("repeatWrite");
          if (has("secure") && has("allowed") && (job !== 3 || has("stored")))
            f.add("audit");
          f.add("written");
          if (q.guest || ((job === 1 || job === 3) && !has("secure")))
            f.add("leaked");
          if (has("locked")) {
            skills.add("Reserved records");
            f.add("reservedWrite");
          }
          if (has("secure")) skills.add("Protected records");
          if (job === 0 && duplicate) {
            finish(false, "Double booking");
            break;
          }
          note("Record stored");
          break;
        }
        case "receipt":
          if (
            saved.has(order) &&
            has("identified") &&
            !has("written") &&
            !has("stored") &&
            job === 0
          ) {
            finish(
              locks.get(q.key) === q.name && has("identified"),
              "Receipt restored",
            );
            skills.add("Retry recovery");
          } else {
            f.add("receipt");
            note("New order");
          }
          break;
        case "queue":
          f.add("queued");
          note("Job released");
          break;
        case "worker":
          if (has("queued")) {
            skills.add("Background jobs");
            f.add("processed");
            note("Accepted in background");
          } else finish(false, "Queue required");
          break;
        case "timer":
          f.add("timed");
          delay = 3;
          note("Waiting two ticks");
          break;
        case "notify":
          alerts++;
          if (
            q.guest ||
            (job === 1 && (!has("allowed") || !has("secure"))) ||
            (job === 3 && !has("stored"))
          )
            f.add("leaked");
          if (has("timed")) skills.add("Scheduled alerts");
          if (has("written")) skills.add("Record alerts");
          if (has("stored") && !has("leaked")) skills.add("File sharing");
          if (has("secure") && has("translated") && !has("leaked"))
            skills.add("Private translation");
          f.add("sent");
          if (job === 1 && !has("translated")) f.add("wrongLanguage");
          note("Alert sent");
          break;
        case "search":
          if (has("hit")) {
            note("Skipped lookup");
          } else {
            q.matches = inventory.filter((item) => item.query === q.key);
            if (q.matches.length) f.add("found");
            note(q.matches.length + " matches");
            if (has("caching")) cache.set(q.key, q.matches);
          }
          break;
        case "rank":
          if (q.matches.length) {
            skills.add("Ranked search");
            f.add("ranked");
            const best = [...q.matches].sort((a, b) => b.rating - a.rating)[0];
            note(best.name + " · " + best.rating + " ★");
          } else note("No results to rank");
          break;
        case "cache":
          if (cache.has(q.key)) {
            hits++;
            q.matches = cache.get(q.key)!;
            if (q.matches.length) f.add("found");
            f.add("hit");
            skills.add("Cached results");
            note("Cache hit");
            if (g.nodes.find((x) => x.id === next)?.k === "search")
              next = g.edges.find((e) => e[0] === next)?.[1];
          } else {
            f.add("caching");
            note("Cache miss");
          }
          break;
        case "pay":
          if (!has("identified") || q.guest) {
            finish(false, "Unverified charge");
            break;
          }
          f.add("charged");
          f.add(has("locked") ? "paidLocked" : "earlyCharge");
          paid.add(order);
          skills.add("Checkout");
          note("Order paid");
          break;
        case "file":
          if (!has("secure") || q.guest || (job === 3 && !has("allowed")))
            f.add("leaked");
          f.add("stored");
          saved.add(order);
          if (has("secure")) skills.add("Private storage");
          note("File stored");
          break;
        case "encrypt":
          f.add("secure");
          note("Payload protected");
          break;
        case "translate":
          f.add("translated");
          note("Message translated");
          break;
        case "analytics":
          if (has("tracked")) f.add("repeatVisit");
          f.add("tracked");
          visits++;
          skills.add("Usage reports");
          note("Visit recorded");
          break;
        case "split": {
          const i = turns.get(q.at) ?? 0;
          next = outgoing[i % outgoing.length];
          turns.set(q.at, i + 1);
          if (outgoing.length === 2 && i > 0) skills.add("Load balancing");
          note("Route " + ((i % Math.max(1, outgoing.length)) + 1));
          break;
        }
        case "reply": {
          const ok =
            !has("leaked") &&
            !q.guest &&
            [
              has("reservedWrite"),
              has("allowed") &&
                has("sent") &&
                has("translated") &&
                !has("wrongLanguage") &&
                has("secure"),
              has("ranked") && (q.id < 2 || has("hit")),
              has("stored") && has("allowed") && has("sent"),
            ][job];
          if (ok)
            skills.add(
              [
                "Ticket booking",
                "Private chat",
                "Product discovery",
                "File delivery",
              ][job],
            );
          finish(
            ok,
            ok
              ? "Delivered"
              : has("leaked")
                ? "Unsafe delivery"
                : [
                    "Unreserved sale",
                    has("wrongLanguage")
                      ? "Sent before translation"
                      : "Incomplete message",
                    "Missing rank or cache",
                    "Missing file or alert",
                  ][job],
          );
          break;
        }
      }
      if (q.done) continue;
      if (next === undefined) {
        finish(false, "Open output");
        continue;
      }
      q.from = q.at;
      q.at = next;
      q.due = tick + delay;
    }
    frames.push({
      events,
      customers: requests.map((q) => ({
        name: q.name,
        key: q.key,
        result: q.result,
        at: q.done ? q.at : q.from,
        done: q.done,
        ok: q.ok,
        changeMet: q.changeMet,
      })),
      sales: paid.size,
      alerts,
      writes: [...writes],
      skills: [...skills],
      hits,
      visits,
      passed,
      errors,
    });
    if (requests.every((q) => q.done)) break;
  }
  return frames;
}
