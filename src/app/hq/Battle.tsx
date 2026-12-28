import { useEffect, useState } from "react";
import type { MetaState } from "@/types";
import { WarRoom } from "./WarRoom";
import { Project, projectKey } from "./Project";
import { Tower } from "./Island";
import { network } from "./layoutModel";
import {
  breachStars,
  blueprint,
  readChallenge,
  rivals,
  cost,
  perks,
  playBattle,
} from "./battleModel";

export function Battle({
  meta,
  pay,
  close,
}: {
  meta: MetaState;
  pay: (n: number) => boolean;
  close: () => void;
}) {
  const [live, wars] = useState(false);
  const [editing, edit] = useState(false);
  const [project, deploy] = useState(() => {
    try {
      const v = Number(localStorage.getItem(projectKey));
      return Number.isInteger(v) && v >= 0 && v <= 6 ? v : 0;
    } catch {
      return 0;
    }
  });
  const [shared, protect] = useState(0),
    [imported, mark] = useState(false);
  const [rival, setRival] = useState(0),
    [code, type] = useState(""),
    [mask, pick] = useState(0);
  const [friend, load] = useState<MetaState | null>(null);
  const [msg, tell] = useState("");
  const [run, show] = useState<ReturnType<typeof playBattle>>([]);
  const [index, seek] = useState(0);
  const defense = rival === -1;
  const target =
    friend ?? (defense ? meta : readChallenge(rivals[rival][1])!.m);
  const net = network(target.buildings);
  const frame = run[index],
    done = frame && index === run.length - 1;
  const stars = frame ? breachStars(frame) : 0;
  const [locked, freeze] = useState<MetaState | null>(null);
  const board = locked ?? target;
  const title = friend
    ? "Shared project"
    : defense
      ? "Your defense"
      : rivals[rival][0] + " · Practice";
  useEffect(() => {
    if (!run.length || done) return;
    const handle = setInterval(
      () => seek((n) => Math.min(run.length - 1, n + 1)),
      130,
    );
    return () => clearInterval(handle);
  }, [run, done]);
  function reset() {
    mark(false);
    show([]);
    seek(0);
    freeze(null);
    tell("");
  }
  function scout(n: number) {
    reset();
    load(null);
    setRival(n);
    pick(0);
  }
  const tools = friend ? shared : defense ? project : 0;
  const replay = blueprint(board, mask, tools);
  const own = network(meta.buildings).broken ? "" : blueprint(meta, 0, project);
  const price = defense ? 0 : cost(mask);
  function start() {
    const frames = playBattle(target, mask, tools);
    if (!frames.length || (!defense && !pay(price))) return;
    freeze(target);
    show(frames);
    seek(0);
    tell("");
  }
  return (
    <div
      className="raid"
      role="dialog"
      aria-label="Guild battle"
      aria-modal="true"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <div className="arena">
        <header>
          <button autoFocus onClick={close}>
            ← HQ
          </button>
          <strong>Guild battle</strong>
          <span>${Math.floor(meta.cash)}</span>
        </header>
        {live && !frame ? (
          <WarRoom
            own={own}
            cash={meta.cash}
            pay={pay}
            back={() => wars(false)}
            replay={(code) => {
              const d = readChallenge(code)!;
              reset();
              mark(true);
              load(d.m);
              protect(d.tools);
              pick(d.mask);
              freeze(d.m);
              show(playBattle(d.m, d.mask, d.tools));
            }}
          />
        ) : editing ? (
          <Project
            live={project}
            back={() => edit(false)}
            deploy={(n) => {
              scout(-1);
              try {
                localStorage.setItem(projectKey, String(n));
              } catch {
                tell(
                  "Local storage unavailable. Defense active this session only.",
                );
              }
              deploy(n);
              edit(false);
            }}
          />
        ) : (
          <>
            <div className="scout">
              <strong>{title}</strong>
              {!frame && (
                <>
                  <button onClick={() => scout((rival + 1) % rivals.length)}>
                    Find rival ›
                  </button>
                  <button onClick={() => scout(-1)}>Defend</button>
                  <button onClick={() => edit(true)}>Build project</button>
                  {location.protocol !== "file:" && (
                    <button onClick={() => wars(true)}>Live wars</button>
                  )}
                </>
              )}
            </div>
            <svg viewBox="0 0 630 226" aria-label="Defense layout">
              <path
                d="M90 149L315 100 540 149"
                fill="none"
                stroke="#272446"
                strokeWidth="23"
              />
              <path
                d="M90 149L315 100 540 149"
                className={frame && !done ? "rush" : ""}
                fill="none"
                stroke={frame && frame.heat >= 70 ? "#ff7a57" : "#79eadd"}
                strokeDasharray="9 10"
                strokeWidth="7"
              />
              {(["cache", "loadBalancer", "server"] as const).map((k, i) => {
                const b = board.buildings.find((b) => b.kind === k)!;
                return (
                  <g
                    key={k}
                    transform={`translate(${90 + i * 225} ${i === 1 ? 100 : 149})`}
                  >
                    <g transform="scale(.84)">
                      <Tower b={b} />
                    </g>
                    <rect
                      x="-84"
                      y="32"
                      width="168"
                      height="40"
                      rx="15"
                      fill="#272446"
                    />
                    <text
                      y="59"
                      textAnchor="middle"
                      fill="#fff5dc"
                      fontSize="21"
                    >
                      {["Cache", "Balancer", "Server"][i]} · Lv {b.level}
                    </text>
                  </g>
                );
              })}
            </svg>
            {frame ? (
              <>
                <div className="raidStats">
                  {Math.ceil(frame.time)}s · Heat {frame.heat}% · Trust{" "}
                  {frame.trust} · {frame.users} served
                </div>
                <progress max={60} value={frame.time} />
                <div
                  className="stars"
                  aria-label={stars + " of 3 breach stars"}
                >
                  {"★".repeat(stars)}
                  <span>{"☆".repeat(3 - stars)}</span>
                </div>
                <h2>
                  {done
                    ? frame.phase === "victory"
                      ? stars
                        ? "Partial breach"
                        : "Defense held"
                      : "Full breach"
                    : perks
                        .filter(
                          (p, i) =>
                            mask & (1 << i) &&
                            frame.time >= p.start &&
                            frame.time < p.end,
                        )
                        .map((p) => p.name)
                        .join(" + ") || "Normal traffic"}
                </h2>
                {done ? (
                  <>
                    <p>
                      Peak heat {frame.peak}% ·{" "}
                      {imported
                        ? "Shared replay"
                        : defense
                          ? "Free rehearsal"
                          : "Spent $" + price}{" "}
                      ·{" "}
                      {frame.phase === "victory"
                        ? "The project survived 60 seconds."
                        : "Try shortening the route or improving server cooling."}
                    </p>
                    <p>
                      Share this replay　<code>{replay}</code>
                    </p>
                    <button
                      onClick={() => {
                        reset();
                        if (friend) scout(0);
                      }}
                    >
                      {live ? "Back to war" : "Back to scouting"}
                    </button>{" "}
                    <button onClick={() => seek(0)}>Replay free</button>
                  </>
                ) : (
                  <button onClick={() => seek(run.length - 1)}>
                    Show result
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="raidStats">
                  {net.broken
                    ? "Repair your HQ links first"
                    : net.efficiency +
                      "% capacity · " +
                      net.delay +
                      " ms delay · " +
                      (net.cooling >= 0 ? "+" : "") +
                      net.cooling +
                      "% cooling"}
                </div>
                <p>
                  {tools
                    ? "Storefront · " +
                      perks
                        .filter((_, i) => tools & (1 << i))
                        .map((p) => p.name)
                        .join(" + ") +
                      " protected. "
                    : ""}
                  {defense
                    ? "Can you survive 60 seconds? Rehearse for free."
                    : "Choose up to two perks. Bring down the project in 60 seconds."}
                </p>
                <details className="rules">
                  <summary>How to earn ★★★</summary>
                  <p>
                    One star at 60% peak heat or 90 trust or less. Two at 85%
                    peak heat or 70 trust or less. Three only when the whole
                    project goes down. The defender wants zero. Battle results
                    are unranked.
                  </p>
                </details>
                <div className="perks">
                  {perks.map((p, i) => (
                    <button
                      key={i}
                      aria-pressed={!!(mask & (1 << i))}
                      disabled={
                        !!mask && !(mask & (1 << i)) && !!(mask & (mask - 1))
                      }
                      onClick={() => pick(mask ^ (1 << i))}
                    >
                      {p.name}
                      <small>
                        +{tools & (1 << i) ? p.rate / 2 : p.rate}/s{" "}
                        {tools & (1 << i) ? "· guarded" : ""}
                      </small>
                      <small>
                        {p.start}–{p.end}s · ${p.cost}
                      </small>
                    </button>
                  ))}
                </div>
                <button
                  className="attack"
                  onClick={start}
                  disabled={!mask || net.broken || price > meta.cash}
                >
                  {defense
                    ? "Test defense"
                    : price > meta.cash
                      ? "Need $" + Math.ceil(price - meta.cash) + " more"
                      : "Attack · $" + price}
                </button>
                <details>
                  <summary>Challenge a friend · Share or enter code</summary>
                  <p>
                    {own ? (
                      <>
                        Your defense　<code>{own}</code>
                      </>
                    ) : (
                      "Reconnect your towers to share a defense."
                    )}
                  </p>
                  <p>
                    Send your code to a friend. A replay code shows the same
                    battle for free. Codes are unranked snapshots.
                  </p>
                  <input
                    aria-label="Challenge code"
                    placeholder="OB1-…"
                    maxLength={24}
                    value={code}
                    onChange={(e) => type(e.target.value)}
                  />
                  <button
                    onClick={() => {
                      const result = readChallenge(code);
                      if (!result)
                        return tell(
                          "Invalid layout or code. Check the three towers.",
                        );
                      reset();
                      protect(result.tools);
                      mark(!!result.mask);
                      setRival(0);
                      load(result.m);
                      pick(result.mask);
                      if (result.mask) {
                        freeze(result.m);
                        show(playBattle(result.m, result.mask, result.tools));
                      }
                    }}
                  >
                    Load code
                  </button>
                </details>
                <p role="status">{msg}</p>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
