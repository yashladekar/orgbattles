import { useEffect, useRef, useState } from "react";
import type { PoolState, Order } from "@/studio/wars";
import { cost, perks, readChallenge } from "./battleModel";
import { network } from "./layoutModel";
const storage = "orgbattle.guild.key";
function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
function identity() {
  try {
    const existing = localStorage.getItem(storage);
    if (existing && /^[a-f0-9]{32}$/.test(existing)) return existing;
    const key = newKey();
    localStorage.setItem(storage, key);
    return key;
  } catch {
    return "";
  }
}
type Game = PoolState["history"][number];
const sum = (hits: Game["own"]) => hits.reduce((v, h) => v + h.stars, 0);
function Score({
  game,
  replay,
}: {
  game: Game;
  replay: (code: string) => void;
}) {
  return (
    <div className="warScore">
      <div className="scout">
        <strong>You　{sum(game.own)} ★</strong>
        <span>
          {game.result
            ? game.result === "Draw"
              ? "Draw"
              : game.result + " won"
            : "vs"}
        </span>
        <strong>
          {sum(game.theirs)} ★　{game.opponent}
        </strong>
      </div>
      {[0, 1, 2].map((i) => (
        <div className="warRow" key={i}>
          {[game.own, game.theirs].map((side, j) => {
            const hit = side[i];
            return (
              <button
                key={j}
                disabled={!hit}
                onClick={() => hit && replay(hit.replay)}
              >
                {hit
                  ? "▶ " + "★".repeat(hit.stars) + "☆".repeat(3 - hit.stars)
                  : "Round " +
                    (i + 1) +
                    " · " +
                    (j && game.ready && i === game.own.length ? "Locked" : "—")}
                {hit && (
                  <small>
                    {perks
                      .filter((_, k) => hit.mask & (1 << k))
                      .map((p) => p.name)
                      .join(" + ")}
                  </small>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
export function WarRoom({
  own,
  cash,
  pay,
  back,
  replay,
}: {
  own: string;
  cash: number;
  pay: (price: number) => boolean;
  back: () => void;
  replay: (code: string) => void;
}) {
  const [state, set] = useState<PoolState | null>(null),
    [msg, tell] = useState(""),
    [mask, pick] = useState(0),
    [invite, type] = useState(""),
    [key, update] = useState(identity),
    [busy, lock] = useState(false);
  const pending = useRef(false);
  const endpoint =
    document.documentElement.dataset.room === "yes"
      ? location.pathname + "/wars"
      : "/api/wars";
  const game = state?.war;
  const rival = game ? readChallenge(game.defense) : null;
  useEffect(() => {
    if (!key) return;
    let disposed = false;
    async function poll() {
      if (pending.current) return;
      pending.current = true;
      try {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, action: "read" }),
          signal: AbortSignal.timeout(8000),
        });
        const v = await r.json();
        if (!disposed) {
          if (r.ok) {
            set(v);
            tell((s) =>
              s.includes("Reconnecting") || s.startsWith("Syncing") ? "" : s,
            );
          } else tell(v.error || "Room unavailable");
        }
      } catch {
        if (!disposed) tell("Host unavailable. Reconnecting…");
      } finally {
        pending.current = false;
      }
    }
    void poll();
    const timer = setInterval(poll, 2000);
    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [key, endpoint]);
  async function order(action: Order["action"]) {
    if (pending.current) {
      tell("Syncing. Try again in a moment.");
      return;
    }
    pending.current = true;
    lock(true);
    tell("");
    const price = cost(mask);
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          key,
          mask,
          defense: own,
          id: game?.id,
          round: game?.own.length,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) throw Error();
      const next: PoolState = await r.json();
      if (action === "attack") {
        pay(price);
        pick(0);
      }
      set(next);
    } catch {
      tell(
        "Could not confirm that order. Check the scoreboard before retrying.",
      );
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  const used = game?.own.some((h) => h.mask === mask);
  return (
    <>
      <div className="scout">
        <strong>Live wars · {state?.tag}</strong>
        <button disabled={busy} onClick={back}>
          ← Battle
        </button>
      </div>
      {msg && <p role="status">{msg}</p>}
      {!key ? (
        <p>Allow local storage to keep your guild identity.</p>
      ) : (
        !state && !msg && <p>Connecting to host…</p>
      )}
      {game && rival ? (
        <>
          <Score game={game} replay={replay} />
          <p>
            Locked defenses · {network(rival.m.buildings).efficiency}% rival
            capacity · Ends {new Date(game.until).toLocaleString()}
          </p>
          {game.waiting ? (
            <p>
              Order locked. Waiting for the rival guild. You can leave and
              return later.
            </p>
          ) : (
            <>
              <p>
                Round {game.own.length + 1} of 3 · Pick one or two events. Use a
                different combination each round.
              </p>
              <div className="perks">
                {perks.map((p, i) => (
                  <button
                    key={i}
                    aria-pressed={!!(mask & (1 << i))}
                    disabled={busy || (mask ^ (1 << i)) === 7}
                    onClick={() => pick(mask ^ (1 << i))}
                  >
                    {p.name}
                    <small>
                      ${p.cost} · {rival.tools & (1 << i) ? "Guarded" : "Open"}
                    </small>
                  </button>
                ))}
              </div>
              <button
                className="attack"
                disabled={busy || !mask || used || cash < cost(mask)}
                onClick={() => order("attack")}
              >
                {used
                  ? "Already used"
                  : cash < cost(mask)
                    ? "Earn more at HQ"
                    : "Lock order · $" + cost(mask)}
              </button>
            </>
          )}
          <p>Tap a scored round to replay it. The highest star total wins.</p>
        </>
      ) : state?.queued ? (
        <>
          <h2>Finding another guild…</h2>
          <p>
            Keep this screen open. Your current HQ and project are locked for
            this search.
          </p>
          <button disabled={busy} onClick={() => order("leave")}>
            Cancel search
          </button>
        </>
      ) : (
        state && (
          <>
            <h2>Three rounds. Nine stars.</h2>
            <p>
              Match another guild on this host. Both sides get 24 hours to play.
              Your defense locks when you queue. Each confirmed order spends the
              acting player’s HQ cash.
            </p>
            <button
              className="attack"
              disabled={!own || busy}
              onClick={() => order("queue")}
            >
              {own ? "Find live rival" : "Repair HQ first"}
            </button>
            <details>
              <summary>Play on the same guild</summary>
              <p>
                This private key gives teammates control of the same war orders
                and history. Only share with trusted teammates. Joining replaces
                this browser’s guild key. Save your old key first.
              </p>
              <code>{key}</code>
              <p>The player starting the search supplies the defense.</p>
              <input
                aria-label="Guild key"
                value={invite}
                placeholder="Teammate key"
                onChange={(e) => type(e.target.value.trim())}
              />
              <button
                disabled={
                  busy || !/^[a-f0-9]{32}$/.test(invite) || key === invite
                }
                onClick={() => {
                  localStorage.setItem(storage, invite);
                  update(invite);
                  set(null);
                  type("");
                  tell("");
                }}
              >
                Join guild
              </button>
            </details>
          </>
        )
      )}
      {state?.history.map((g) => (
        <details key={g.id}>
          <summary>
            {g.result === "Draw"
              ? "Draw"
              : g.result === state.tag
                ? "Victory"
                : "Defeat"}{" "}
            · {sum(g.own)} – {sum(g.theirs)} vs {g.opponent}
          </summary>
          <Score game={g} replay={replay} />
        </details>
      ))}
    </>
  );
}
