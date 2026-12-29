import {
  useCallback,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import {
  getBuildingSpec,
  getServerLevel,
  META_SPEC,
} from "@/registries/buildings";
import {
  buildingLevel,
  leagueFor,
  upgradeRemainingSec,
} from "@/meta/metaEngine";
import type { MetaState } from "@/types";
import { network, relocate } from "./layoutModel";
import { Island, Skyline } from "./Island";
import { Guide } from "../../studio/Guide";
import { Battle } from "./Battle";
import { preview } from "./forecast";

type Props = {
  meta: MetaState;
  office: ReactNode;
  sound: ReactNode;
  pay: (n: number) => boolean;
  run: () => void;
  reset: () => void;
  upgrade: (id: number) => void;
  move: (id: number, x: number, y: number) => void;
  blocked: string;
};
export function Base({
  meta,
  office,
  sound,
  pay,
  run,
  reset,
  upgrade,
  move,
  blocked,
}: Props) {
  const [battle, openBattle] = useState(false);
  const [id, select] = useState<number | null>(null),
    [moving, moveMode] = useState(false),
    [zoom, setZoom] = useState(1),
    [home, center] = useState(0);
  const [note, tell] = useState("Tap a tower to inspect it · Drag to move");
  const [test, show] = useState<ReturnType<typeof preview>[]>([]);
  const [trial, labelTrial] = useState("");
  const [frame, scrub] = useState(0),
    [playing, play] = useState(false);
  const net = network(meta.buildings);
  const [undo, remember] = useState<{
    id: number;
    x: number;
    y: number;
  } | null>(null);
  const routePanel = useRef<HTMLDialogElement>(null);
  const serverLevel = buildingLevel(meta, "server");
  const dialog = useRef<HTMLDialogElement>(null);
  const b = meta.buildings.find((v) => v.id === id),
    spec = b && getBuildingSpec(b.kind);
  const def = getServerLevel(buildingLevel(meta, "server"));
  const next = b && spec?.levels[b.level],
    remaining = b ? Math.ceil(upgradeRemainingSec(b, meta.lastSeenAt)) : 0;
  const league = leagueFor(meta),
    goal = META_SPEC.leagues.find((l) => l.minTrophies > meta.trophies);
  const need = next ? Math.max(0, Math.ceil(next.cost - meta.cash)) : 0;
  function clear() {
    select(null);
    moveMode(false);
    play(false);
    show([]);
    tell("");
  }
  function choose(n: number) {
    clear();
    select(n);
  }
  const place = useCallback(
    (who: number, x: number, y: number) => {
      const was = meta.buildings.find((v) => v.id === who);
      if (!was) return;
      const proposed = relocate(meta, who, x, y);
      if (proposed === meta) {
        tell("Choose a free tile on the roof.");
        return;
      }
      remember({ id: who, x: was.x, y: was.y });
      move(who, x, y);
      const impact = network(proposed.buildings);
      tell(
        impact.broken
          ? "Red link · Move the endpoints within six tiles."
          : impact.efficiency === 100
            ? "Full throughput · All links ready"
            : impact.efficiency +
              "% throughput · Try shorter links and leave space around the server.",
      );
    },
    [meta, move, remember, tell],
  );
  function previous() {
    if (!undo) return;
    const prior = relocate(meta, undo.id, undo.x, undo.y);
    if (network(prior.buildings).broken) return;
    show([preview(meta), preview(prior)]);
    labelTrial("Before move");
    scrub(0);
    play(true);
    moveMode(false);
  }
  function drill(without?: "cache" | "loadBalancer") {
    const current = preview(meta);
    if (!current.length) {
      routePanel.current?.showModal();
      return;
    }
    labelTrial(
      without === "cache"
        ? "No cache"
        : without === "loadBalancer"
          ? "No balancer"
          : next
            ? spec?.name + " +1"
            : "",
    );
    show([
      current,
      without
        ? preview(meta, undefined, without)
        : next
          ? preview(meta, b)
          : [],
    ]);
    scrub(0);
    play(true);
    moveMode(false);
  }
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (frame >= Math.max(...test.map((v) => v.length)) - 1) play(false);
      else scrub(frame + 1);
    }, 105);
    return () => clearTimeout(timer);
  }, [playing, frame, test]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        document.querySelector(".guild .raid, .guild .firstRun[open]") ||
        dialog.current?.open ||
        routePanel.current?.open
      )
        return;
      if (e.key === "Escape") {
        if (test.length) {
          show([]);
          play(false);
        } else clear();
      }
      if (["1", "2", "3"].includes(e.key)) {
        const v = meta.buildings[+e.key - 1];
        if (v) {
          clear();
          select(v.id);
        }
      }
      if (moving && b && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const x =
            b.x +
            Number(e.key === "ArrowRight") -
            Number(e.key === "ArrowLeft"),
          y = b.y + Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
        if (!meta.buildings.some((v) => v.x === x && v.y === y))
          place(b.id, x, y);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [meta, b, moving, move, test, place]);
  return (
    <main className="guild">
      <Skyline />
      <Island
        now={meta.lastSeenAt}
        key={home}
        buildings={meta.buildings}
        selected={id}
        moving={moving}
        zoom={zoom}
        choose={choose}
        dismiss={clear}
        place={(who, x, y) => {
          place(who, x, y);
          moveMode(false);
        }}
      />
      {!test.length && (
        <button
          className={"routeStatus " + (net.broken ? "broken" : "")}
          onClick={() => routePanel.current?.showModal()}
        >
          {net.broken
            ? "⚠ Link down"
            : net.delay + " ms · " + net.efficiency + "% throughput"}
          <small>
            {net.broken
              ? "Inspect cables"
              : net.cooling === 0
                ? "Cooling stable"
                : (net.cooling > 0 ? "+" : "") + net.cooling + "% heat limit"}
          </small>
        </button>
      )}
      <dialog ref={routePanel} aria-label="Route inspector">
        <b>Network route</b>
        {net.links.map((l) => (
          <p key={l.from.id}>
            {getBuildingSpec(l.from.kind).name} →{" "}
            {getBuildingSpec(l.to.kind).name} · {l.length} tiles ·{" "}
            {l.length > 6
              ? "Disconnected"
              : l.length <= 3
                ? "Fast"
                : (l.length - 3) * 4 + " ms"}
          </p>
        ))}
        <p>
          Count horizontal and vertical steps. The first three per cable are
          free. Each extra step adds 4 ms and costs 8% throughput. A cable
          cannot reach beyond six steps.
        </p>
        <p>
          Each tower beside Server HQ costs 15% heat tolerance. Blue fan tiles
          add 20%. If the total falls below zero, throughput drops by the same
          number of points.
        </p>
        <p>
          {serverLevel === 1
            ? "Upgrade Server HQ to level 2 to unlock four fan tiles."
            : serverLevel === 2
              ? "Four fan tiles online. Level 3 opens four more."
              : "Both cooling decks online."}
        </p>
        <div className="tools">
          {undo && (
            <button
              onClick={() => {
                move(undo.id, undo.x, undo.y);
                remember(null);
                clear();
                routePanel.current?.close();
              }}
            >
              Undo move
            </button>
          )}
          <button
            className="green"
            onClick={() => {
              routePanel.current?.close();
              const n =
                net.links.find((l) => l.length > 6)?.from.id ??
                meta.buildings.find((v) => v.kind === "loadBalancer")?.id;
              if (n) {
                choose(n);
                moveMode(true);
              }
            }}
          >
            Adjust route
          </button>
          <button onClick={() => routePanel.current?.close()}>Close</button>
        </div>
      </dialog>
      {battle && (
        <Battle meta={meta} pay={pay} close={() => openBattle(false)} />
      )}
      <div className="guildName">
        <button
          onClick={() => dialog.current?.showModal()}
          aria-label="Guild record"
        >
          <i>★</i>
          <span>
            {league.name}
            <small>
              {meta.trophies} trophies{" "}
              {goal
                ? "· " + (goal.minTrophies - meta.trophies) + " to promote"
                : ""}
            </small>
          </span>
        </button>
        <div className="destinations">
          {office}
          <button onClick={() => openBattle(true)}>⚔ Battle</button>
        </div>
      </div>
      <div className="wallet">
        <div>
          <i>$</i>
          <span>
            {Math.floor(meta.cash).toLocaleString("en-US")}{" "}
            <small>
              {meta.cash >= def.cashCap
                ? "FULL"
                : "+" + def.incomePerSec + "/s"}
            </small>
          </span>
          <progress value={meta.cash} max={def.cashCap} />
        </div>
        <div>
          <i>♟</i>
          <span>
            {meta.users.toLocaleString("en-US")} <small>users</small>
          </span>
          <progress value={meta.users} max={def.usersCap} />
        </div>
      </div>
      <div className="camera">
        <Guide
          area="Guild HQ"
          lessons={[
            [
              "Keep your first project online",
              "You run a software company. Start with a free traffic test. Watch how many users get served and how hot your server gets. Open Guide anytime for the next step.",
              "Test load",
              () => {
                clear();
                drill();
              },
            ],
            [
              "Arrange your towers",
              "Cache handles repeat visits. The Balancer shares the work. Drag it closer to the Server and compare the result with Test last move. Check the meter for broken links.",
              "See route",
              () => routePanel.current?.showModal(),
            ],
            [
              "Earn and upgrade",
              "HQ generates cash over time. Select a tower to compare an upgrade before paying. Server levels 2 and 3 unlock cooling decks.",
              "Inspect server",
              () => choose(meta.buildings.find((b) => b.kind === "server")!.id),
            ],
            [
              "Run a 60-second shift",
              "Keep heat below 100% and trust above zero. Tap stations in Server Room to trace traffic. Use Product Board to ship features and World Map to grow. The clock runs across all three views.",
              "Run shift",
              () => (net.broken ? routePanel.current?.showModal() : run()),
            ],
            [
              "Build your defense",
              "Choose Battle → Build project. Follow the guided shop or choose Free build to connect your own paths. Fit libraries, deploy and test in Defend for free.",
              "Open battle",
              () => openBattle(true),
            ],
            [
              "Challenge a rival",
              "Find rival cycles practice projects. Pick up to two events and spend HQ cash. Share a code for a friend challenge. On a multiplayer host, Live wars pairs guilds for three rounds.",
              "Scout rivals",
              () => openBattle(true),
            ],
            [
              "Work in the office",
              "Office opens client projects with a separate budget. Follow the client brief, build a workflow, test it and deliver. Return to HQ to manage your base.",
              "Explore HQ",
              () => clear(),
            ],
          ]}
        />
        {sound}
        <button
          aria-label="Zoom in"
          onClick={() => setZoom(Math.min(2, zoom + 0.2))}
        >
          +
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => setZoom(Math.max(0.45, zoom - 0.2))}
        >
          −
        </button>
        <button
          aria-label="Center map"
          onClick={() => {
            center(home + 1);
            setZoom(1);
          }}
        >
          ◎
        </button>
      </div>
      {!test.length && !b && (
        <div className="launch">
          <button
            className="fight"
            onClick={() =>
              net.broken ? routePanel.current?.showModal() : run()
            }
          >
            <strong>{net.broken ? "Repair link" : "⚡ Run shift"}</strong>
            <small>Viral surge · 60s</small>
          </button>
          <div className="belt">
            {meta.buildings.map((v) => (
              <button key={v.id} onClick={() => choose(v.id)}>
                <i className={v.kind}>
                  {v.kind === "server" ? "▤" : v.kind === "cache" ? "ϟ" : "⇆"}
                </i>
                {v.kind === "loadBalancer"
                  ? "Balancer"
                  : v.kind === "server"
                    ? "Server"
                    : "Cache"}
                <small>
                  {v.upgradeEndsAt
                    ? "↑ " +
                      Math.ceil(upgradeRemainingSec(v, meta.lastSeenAt)) +
                      "s"
                    : "Lv. " + v.level}
                </small>
              </button>
            ))}
          </div>
          <button className="practice" onClick={() => drill()}>
            ▶ Test load<small>Free rehearsal</small>
          </button>
        </div>
      )}
      {note && !b && !test.length && <div className="tip">{note}</div>}
      {b && spec && !test.length && (
        <div className={moving ? "command placing" : "command"}>
          <button className="x" aria-label="Close selection" onClick={clear}>
            ×
          </button>
          <b>
            {spec.name} · Lv. {b.level}
          </b>
          <p>
            {moving
              ? "Green is fastest. Amber slows traffic. Red breaks a link."
              : spec.description}
          </p>
          <p>
            {note ||
              (!moving &&
                next &&
                "Capacity " +
                  Math.round(spec.levels[b.level - 1].capacityMul * 100) +
                  "% → " +
                  Math.round(next.capacityMul * 100) +
                  "%" +
                  (b.kind === "server"
                    ? " · Income +$" +
                      getServerLevel(b.level + 1).incomePerSec +
                      "/s"
                    : ""))}
          </p>
          <div className="tools">
            <button
              onClick={() => {
                moveMode(!moving);
                tell("");
              }}
            >
              {moving ? "Done" : "✥ Move"}
            </button>
            <button onClick={() => drill()}>
              {next ? "Compare" : "Test load"}
            </button>
            <button
              className="green"
              disabled={!next || !!remaining || need > 0}
              onClick={() => {
                tell("");
                upgrade(b.id);
              }}
            >
              {!next
                ? "Max level"
                : remaining
                  ? "Building · " + remaining + "s"
                  : need
                    ? next.cost > def.cashCap
                      ? "Raise server cap"
                      : "Need $" + need
                    : "Upgrade $" +
                      next.cost +
                      " · " +
                      next.upgradeTimeSec +
                      "s"}
            </button>
          </div>
          {undo && !moving && (
            <div className="tools">
              <button
                onClick={() => {
                  move(undo.id, undo.x, undo.y);
                  remember(null);
                  clear();
                }}
              >
                Undo move
              </button>
              {!net.broken &&
                !network(relocate(meta, undo.id, undo.x, undo.y).buildings)
                  .broken && <button onClick={previous}>Test last move</button>}
            </div>
          )}
          {remaining > 0 && next && (
            <progress
              value={next.upgradeTimeSec - remaining}
              max={next.upgradeTimeSec}
            />
          )}
        </div>
      )}
      {!!test.length && (
        <div className="command">
          <button
            className="x"
            aria-label="Close test"
            onClick={() => {
              show([]);
              play(false);
            }}
          >
            ×
          </button>
          <b>Surge rehearsal · {frame + 1}s</b>
          <p>Same traffic without player input. No cash or trophies at risk.</p>
          <div className="tools">
            <button onClick={() => drill("cache")}>Cut cache</button>
            <button onClick={() => drill("loadBalancer")}>Cut balancer</button>
            <button onClick={() => drill()}>
              {next ? "Test upgrade" : "Restore"}
            </button>
          </div>
          {test.map((samples, i) => {
            const v = samples[Math.min(frame, samples.length - 1)];
            return (
              v && (
                <div key={i} className="sample">
                  <strong>{i ? trial : "Current"}</strong>
                  <span>{v.users} served</span>
                  <span>Heat {v.heat}</span>
                  <span>
                    {v.phase === "running" ? "Trust " + v.trust : v.phase}
                  </span>
                </div>
              )
            );
          })}
          <div className="tools">
            <button
              onClick={() => {
                if (
                  !playing &&
                  frame === Math.max(...test.map((v) => v.length)) - 1
                )
                  scrub(0);
                play(!playing);
              }}
            >
              {playing ? "Pause" : "Play"}
            </button>
            <input
              aria-label="Rehearsal time"
              type="range"
              min={0}
              max={Math.max(...test.map((v) => v.length)) - 1}
              value={frame}
              onChange={(e) => {
                play(false);
                scrub(+e.target.value);
              }}
            />
            <button className="green" onClick={run}>
              Run shift
            </button>
          </div>
        </div>
      )}
      {blocked && <div className="tip">{blocked}</div>}
      <dialog ref={dialog}>
        <b>{league.name} · Guild record</b>
        <p>
          {meta.shiftWins} wins in {meta.shiftsPlayed} shifts · Best score{" "}
          {meta.bestScore}
        </p>
        <p>
          Capacity · ${def.cashCap} cash and {def.usersCap} users. Upgrade the
          server to expand. Open the network meter to see which links slow down
          traffic.
        </p>
        <details>
          <summary>Reset guild</summary>
          <p>
            This permanently clears HQ upgrades and shift history. Office
            projects stay intact.
          </p>
          <button
            onClick={() => {
              dialog.current?.close();
              clear();
              reset();
            }}
          >
            Erase guild and restart
          </button>
        </details>
        <button className="green" onClick={() => dialog.current?.close()}>
          Back to base
        </button>
      </dialog>
    </main>
  );
}
