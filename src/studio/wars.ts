import { createHash, randomUUID } from "node:crypto";
import {
  mkdirSync,
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import {
  blueprint,
  readChallenge,
  playBattle,
  breachStars,
} from "../app/hq/battleModel";

type Hit = { mask: number; stars: number; replay: string; peak: number };
type Team = { tag: string; key: string; defense: string; hits: Hit[] };
type War = { id: string; teams: Team[]; until: number; result?: string };
type Ticket = { team: Team; seen: number };
type Store = { wars: War[] };
export type Order = {
  key: string;
  action: "read" | "queue" | "leave" | "attack";
  defense?: string;
  mask?: number;
  round?: number;
  id?: string;
};
function total(t: Team) {
  return t.hits.reduce((n, h) => n + h.stars, 0);
}
export function createPool(dir: string) {
  const file = join(dir, "wars.json");
  let data: Store = existsSync(file)
    ? JSON.parse(readFileSync(file, "utf8"))
    : { wars: [] };
  const tickets = new Map<string, Ticket>();
  function save() {
    try {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      writeFileSync(file + ".tmp", JSON.stringify(data), { mode: 0o600 });
      renameSync(file + ".tmp", file);
    } catch (err) {
      data = existsSync(file)
        ? JSON.parse(readFileSync(file, "utf8"))
        : { wars: [] };
      throw err;
    }
  }
  function finish(w: War) {
    const [a, b] = w.teams;
    w.result =
      total(a) === total(b) ? "Draw" : (total(a) > total(b) ? a : b).tag;
  }
  return (o: Order, now = Date.now()) => {
    const { key, action } = o;
    if (
      typeof key !== "string" ||
      !/^[a-f0-9]{32}$/.test(key) ||
      !["queue", "leave", "read", "attack"].includes(action)
    )
      throw Error("Invalid guild request");
    const tag =
      "Guild " +
      createHash("sha256").update(key).digest("hex").slice(0, 10).toUpperCase();
    for (const [k, v] of tickets) if (now - v.seen >= 30000) tickets.delete(k);
    let changed = false;
    for (const w of data.wars)
      if (!w.result && w.until <= now) {
        finish(w);
        changed = true;
      }
    if (changed) save();
    const mine = (w: War) => w.teams.some((t) => t.key === key);
    let current = data.wars.find((w) => !w.result && mine(w));
    if (action === "leave") tickets.delete(key);
    if (action === "queue" && !current && !tickets.has(key)) {
      const d = typeof o.defense === "string" && readChallenge(o.defense);
      if (!d || d.mask) throw Error("Repair the HQ route before joining");
      const team = { tag, key, defense: blueprint(d.m, 0, d.tools), hits: [] };
      const rival = tickets.values().next().value;
      if (!rival) tickets.set(key, { team, seen: now });
      else {
        tickets.delete(rival.team.key);
        current = {
          id: randomUUID(),
          teams: [rival.team, team],
          until: now + 86400000,
        };
        data.wars.unshift(current);
        save();
      }
    }
    if (action === "attack") {
      if (!current || current.id !== o.id) throw Error("Refresh this war");
      const own = current.teams.find((t) => t.key === key)!;
      const other = current.teams.find((t) => t.key !== key)!;
      const mask = o.mask;
      if (
        own.hits.length !== o.round ||
        own.hits.length >= 3 ||
        own.hits.length > other.hits.length ||
        !Number.isInteger(mask) ||
        !mask ||
        mask < 1 ||
        mask > 6 ||
        own.hits.some((h) => h.mask === mask)
      )
        throw Error("Order unavailable or already played");
      const d = readChallenge(other.defense)!;
      const frame = playBattle(d.m, mask, d.tools).at(-1)!;
      own.hits.push({
        mask,
        stars: breachStars(frame),
        peak: frame.peak,
        replay: blueprint(d.m, mask, d.tools),
      });
      if (own.hits.length === 3 && other.hits.length === 3) finish(current);
      save();
    }
    const ticket = tickets.get(key);
    if (ticket) ticket.seen = now;
    function view(w: War) {
      const a = w.teams.find((t) => t.key === key)!,
        b = w.teams.find((t) => t.key !== key)!;
      // Conceal the other side's order until both guilds commit.
      const revealed = w.result ? b.hits : b.hits.slice(0, a.hits.length);
      return {
        id: w.id,
        until: w.until,
        result: w.result,
        opponent: b.tag,
        defense: b.defense,
        own: a.hits,
        theirs: revealed,
        waiting: a.hits.length > b.hits.length,
        ready: b.hits.length > a.hits.length,
      };
    }
    return {
      tag,
      queued: !!ticket,
      war: current && !current.result ? view(current) : null,
      history: data.wars
        .filter((w) => w.result && mine(w))
        .slice(0, 10)
        .map(view),
    };
  };
}
export type PoolState = ReturnType<ReturnType<typeof createPool>>;
let pool: ReturnType<typeof createPool> | undefined;
export function handleWar(input: Order) {
  pool ??= createPool(
    process.env.ORGBATTLE_WAR_DIR || join(homedir(), ".orgbattle-dev"),
  );
  return pool(input);
}
