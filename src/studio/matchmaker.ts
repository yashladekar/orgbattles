import { briefs } from "./workshop";
import { createHub } from "./rooms";
import type { RequestData, ResponseData } from "@/types/room";

type Ticket = { chapter: number; last: number; seat?: string };
const waitingMs = 30_000;
const pickupMs = 120_000;

// The queue owns a separate room pool. A private invitation must never select
// an opponent in the public pool or disclose that opponent's invitation.
export function createMatchmaker() {
  const hub = createHub({ recycleEmpty: true });
  const tickets = new Map<string, Ticket>();
  const sessions = new Map<string, string>();
  function remove(key: string) {
    const seat = tickets.get(key)?.seat;
    if (seat) sessions.delete(seat);
    tickets.delete(key);
  }
  function sweep(now: number) {
    for (const [key, t] of tickets)
      if (now - t.last >= (t.seat ? pickupMs : waitingMs)) remove(key);
  }
  function view(data: ResponseData) {
    delete data.rivalCode;
    return data;
  }
  function read(seat: string, now: number) {
    return view(hub({ action: "read", token: seat }, now));
  }
  function find(key: string, chapter: number, now = Date.now()) {
    sweep(now);
    if (
      typeof key !== "string" ||
      !key ||
      key.length > 128 ||
      !Number.isInteger(chapter) ||
      !briefs[chapter]
    )
      throw Error("Choose a valid project.");
    const ticket = tickets.get(key);
    if (ticket) {
      if (ticket.chapter !== chapter)
        throw Error("Cancel the current search first.");
      ticket.last = now;
      if (ticket.seat) return read(ticket.seat, now);
    }
    // Scanning the bounded insertion-ordered map gives the oldest compatible
    // waiter priority. Refreshing a heartbeat never changes its place.
    const peer = Array.from(tickets.entries()).find(
      ([id, t]) => id !== key && !t.seat && t.chapter === chapter,
    );
    if (!peer) {
      if (!ticket) {
        if (tickets.size >= 256)
          throw Error("The queue is full. Try again shortly.");
        tickets.set(key, { chapter, last: now });
      }
      return null;
    }
    // Allocate both seats synchronously before publishing either assignment.
    const left = hub({ action: "create", chapter }, now);
    const right = hub(
      { action: "join", role: "Lead", code: left.rivalCode },
      now,
    );
    for (const [id, seat] of [
      [peer[0], left.token],
      [key, right.token],
    ] as const) {
      tickets.set(id, { chapter, last: now, seat });
      sessions.set(seat, id);
    }
    return view(right);
  }
  // When a pairing wins a race with cancellation, return that assignment.
  // The caller can then leave deliberately rather than orphaning a lead.
  function cancel(key: string, now = Date.now()) {
    sweep(now);
    const seat = tickets.get(key)?.seat;
    if (seat) {
      tickets.get(key)!.last = now;
      return read(seat, now);
    }
    remove(key);
    return null;
  }
  function play(input: RequestData, now = Date.now()) {
    sweep(now);
    if (input.action === "create") throw Error("Find a rival first.");
    const result = hub(input, now);
    const key = sessions.get(result.token);
    if (key) {
      if (input.action === "leave") remove(key);
      else tickets.get(key)!.last = now;
    }
    return view(result);
  }
  return { find, cancel, play };
}
