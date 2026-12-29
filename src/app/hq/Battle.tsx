import { useEffect, useState } from "react";
import type { MetaState } from "@/types";
import { WarRoom } from "./WarRoom";
import { Project, projectKey } from "./Project";
import { Blueprint } from "./Blueprint";
import { BattleStage } from "./BattleStage";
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
  const [lab, repair] = useState<number | null>(null);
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
  const [paused, pause] = useState(false),
    [speed, rate] = useState(4),
    [focus, inspect] = useState(-1);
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
    if (!run.length || done || paused) return;
    const handle = setInterval(
      () => seek((n) => Math.min(run.length - 1, n + 1)),
      1000 / speed,
    );
    return () => clearInterval(handle);
  }, [run, done, paused, speed]);
  function reset() {
    pause(false);
    inspect(-1);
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
    pause(false);
    inspect(-1);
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
        {lab !== null ? (
          <Blueprint
            key={lab}
            lab={lab}
            back={() => repair(null)}
            deploy={() => repair(lab === 2 ? null : lab + 1)}
          />
        ) : live && !frame ? (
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
                  <button onClick={() => repair(0)}>Repair lab</button>
                  {location.protocol !== "file:" &&
                    document.documentElement.dataset.preview !== "offline" && (
                      <button onClick={() => wars(true)}>Live wars</button>
                    )}
                </>
              )}
            </div>
            <BattleStage
              board={board}
              frame={frame}
              mask={mask}
              focus={focus}
              still={paused || !!done}
              inspect={(i) => {
                inspect(i === focus ? -1 : i);
                if (frame && !done) pause(true);
              }}
            />
            {focus !== -1 && (
              <p role="status">
                {
                  [
                    frame
                      ? frame.hits + " repeat requests handled by Cache."
                      : "Cache takes repeat traffic off the server.",
                    frame
                      ? frame.served +
                        " requests served by the server after balancing."
                      : "The Balancer increases server throughput.",
                    frame
                      ? frame.lost +
                        " requests dropped. Peak heat reached " +
                        frame.peak +
                        "%."
                      : "The Server processes the remaining work. Leave room for cooling.",
                  ][focus]
                }
              </p>
            )}
            {frame ? (
              <>
                <div className="raidStats">
                  {Math.ceil(frame.time)}s · Heat {frame.heat}% · Trust{" "}
                  {frame.trust} · {frame.users} served
                </div>
                <div className="film">
                  <button
                    onClick={() => {
                      if (done) seek(0);
                      pause(done ? false : !paused);
                    }}
                  >
                    {done ? "Replay" : paused ? "Resume" : "Pause"}
                  </button>
                  <input
                    type="range"
                    aria-label="Battle time"
                    min="0"
                    max={run.length - 1}
                    value={index}
                    onChange={(e) => {
                      pause(true);
                      seek(+e.target.value);
                    }}
                  />
                  <button
                    aria-label="Playback speed"
                    onClick={() => rate(speed === 8 ? 1 : speed === 1 ? 4 : 8)}
                  >
                    {speed}×
                  </button>
                </div>
                {!done && (
                  <div className="jumps">
                    {perks.map((p, i) =>
                      mask & (1 << i) && p.start <= run.length ? (
                        <button
                          key={p.name}
                          onClick={() => {
                            pause(true);
                            seek(p.start - 1);
                          }}
                        >
                          {p.start}s · {p.name}
                        </button>
                      ) : null,
                    )}
                  </div>
                )}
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
                    <button
                      onClick={() =>
                        repair(perks.findIndex((_, i) => !!(mask & (1 << i))))
                      }
                    >
                      Practice repair
                    </button>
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
