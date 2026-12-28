import { contest } from "./market";
import {
  makeOffer,
  settle,
  initialProduct,
  operate,
  type Product,
} from "./products";
import { randomUUID } from "node:crypto";
import type { Seat, Side, RequestData, ResponseData } from "@/types/room";
import type { Plan } from "@/types/studio";
import { briefs, starter, decodePlan, evaluate } from "./workshop";
interface Team {
  bid?: number;
  product: Product;
  code: string;
  plan: Plan;
  seats: Map<Seat, { token: string; last: number }>;
  revision: number;
  signed: boolean;
  delivered: boolean;
  log: string[];
}
interface Game {
  chapter: number;
  last: number;
  teams: [Team, Team];
}
function team(ch: number): Team {
  return {
    product: initialProduct(),
    code: randomUUID().slice(0, 13),
    plan: starter(ch),
    seats: new Map(),
    revision: 0,
    signed: false,
    delivered: false,
    log: [],
  };
}
const roles: Seat[] = ["Lead", "Developer", "Operations", "QA"];
export function createHub({ recycleEmpty = false } = {}) {
  const games = new Set<Game>();
  return (input: RequestData, now = Date.now()): ResponseData => {
    const { action, code, role, token } = input;
    for (const g of games) {
      if (now - g.last > 3600000) {
        games.delete(g);
        continue;
      }
      for (const t of g.teams)
        for (const [r, m] of t.seats)
          if (now - m.last >= 120000) t.seats.delete(r);
      if (recycleEmpty && g.teams.every((t) => t.seats.size === 0))
        games.delete(g);
    }
    let game: Game | undefined,
      side: Side = 0;
    if (action === "create") {
      const ch = input.chapter;
      if (
        games.size >= 64 ||
        ch === undefined ||
        !Number.isInteger(ch) ||
        !briefs[ch]
      )
        throw Error("Cannot open a new room.");
      game = { chapter: ch, last: now, teams: [team(ch), team(ch)] };
      games.add(game);
    } else {
      if (typeof code !== "string" && typeof token !== "string")
        throw Error("Missing invitation.");
      for (const g of games)
        for (const i of [0, 1] as const) {
          const t = g.teams[i];
          if (
            action === "join"
              ? t.code === code
              : [...t.seats.values()].some((m) => m.token === token)
          ) {
            game = g;
            side = i;
          }
        }
    }
    if (!game)
      throw Error(
        "Session expired or invitation invalid. Rejoin with your team's code.",
      );
    const t = game.teams[side],
      other = game.teams[1 - side];
    const log = (line: string) => {
      t.log = [line, ...t.log].slice(0, 5);
    };
    if (action === "create" || action === "join") {
      const seat = action === "create" ? "Lead" : role;
      if (!seat || !roles.includes(seat) || t.seats.has(seat))
        throw Error("Pick a vacant role.");
      t.seats.set(seat, { token: randomUUID(), last: now });
      log(seat + " joined.");
      return read(seat);
    }
    const seat = roles.find((r) => t.seats.get(r)?.token === token && !!token);
    if (!seat) throw Error("Seat expired.");
    if (action === "leave") {
      const data = read(seat);
      t.seats.delete(seat);
      log(seat + " left.");
      return data;
    }
    if (action === "read") return read(seat);
    if (action === "product") {
      const op = input.operation;
      if (!op || input.productRevision !== t.product.revision)
        throw Error(
          "The product changed. Check the updated draft and try again.",
        );
      if (seat !== "Lead" && op.kind !== "toggle" && op.kind !== "reset")
        throw Error("Only the lead can spend guild funds.");
      if (op.kind === "withdraw") {
        if (t.bid === undefined) throw Error("No price locked.");
        t.bid = undefined;
        t.product.revision++;
        log("Lead withdrew the offer.");
        return read(seat);
      }
      if (t.bid !== undefined)
        throw Error("Withdraw the market offer before editing.");
      if (op.kind === "bid") {
        const funds = (team: Team) =>
          team.delivered ? evaluate(team.plan, game!.chapter).profit : 0;
        const myOffer = makeOffer(t.product, op.tier, funds(t));
        if (other.bid === undefined) {
          t.bid = op.tier;
          t.product.revision++;
          log("Lead locked a market offer.");
          return read(seat);
        }
        const theirOffer = makeOffer(other.product, other.bid, funds(other));
        const pair =
          side === 0
            ? contest(myOffer, theirOffer, t.product.market.round)
            : contest(theirOffer, myOffer, t.product.market.round);
        for (const i of [0, 1] as const) {
          const team = game.teams[i];
          team.product = settle(team.product, pair[i]);
          team.bid = undefined;
          team.log = [team.product.last, ...team.log].slice(0, 5);
        }
        return read(seat);
      }
      t.product = operate(
        t.product,
        op,
        t.delivered ? evaluate(t.plan, game.chapter).profit : 0,
      );
      log(
        seat +
          " · " +
          (op.kind === "launch" || op.kind === "month"
            ? t.product.last
            : "Edited product draft."),
      );
      return read(seat);
    }
    if (t.delivered) throw Error("Already handed over.");
    if (input.revision !== t.revision)
      throw Error("Team build changed. Pull the latest version.");
    const covers = (role: Seat) =>
      role === seat || (seat === "Lead" && !t.seats.has(role));
    if (action === "publish") {
      const proposal = decodePlan(input.plan, game.chapter);
      if (!proposal || seat === "QA")
        throw Error("Review the team build before signing.");
      const p = t.plan;
      if (covers("Lead")) {
        p.fee = proposal.fee;
        p.days = proposal.days;
        p.hire = proposal.hire;
      }
      if (covers("Developer")) p.steps = proposal.steps;
      if (covers("Operations")) {
        p.apps = proposal.apps;
        p.queue = proposal.queue;
        p.cache = proposal.cache;
      }
      t.revision++;
      t.signed = false;
      log(seat + " published v" + t.revision + ". QA needed.");
    } else if (action === "verify") {
      if (!covers("QA")) throw Error("The QA player signs off on this build.");
      const check = evaluate(t.plan, game.chapter);
      if (!check.ok) throw Error(check.failures.join(" • "));
      t.signed = true;
      log("QA approved v" + t.revision + ".");
    } else if (action === "ship") {
      if (!t.signed || seat !== "Lead" || !evaluate(t.plan, game.chapter).ok)
        throw Error("Lead needs QA approval to deliver.");
      t.delivered = true;
      log("Client accepted the team build.");
    } else throw Error("Unknown action.");
    return read(seat);
    function read(r: Seat): ResponseData {
      const m = t.seats.get(r)!;
      m.last = now;
      game!.last = now;
      return {
        bid: t.bid,
        rivalReady: other.bid !== undefined,
        rivalLive: !!other.product.live.length,
        product: structuredClone(t.product),
        token: m.token,
        code: t.code,
        rivalCode: r === "Lead" ? other.code : undefined,
        chapter: game!.chapter,
        role: r,
        side,
        plan: structuredClone(t.plan),
        revision: t.revision,
        members: [...t.seats.keys()],
        signed: t.signed,
        delivered: t.delivered,
        rivalDelivered: other.delivered,
        rivalScore:
          t.delivered && other.delivered
            ? evaluate(other.plan, game!.chapter).score
            : undefined,
        log: t.log.slice(),
      };
    }
  };
}
