import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Block, Plan, Check } from "@/types/studio";
import { blocks, evaluate, briefs } from "./workshop";
import { Venue } from "./Venue";
const paths: Record<Block, string> = {
  inspect: "M17 17L24 24 M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11",
  hold: "M5 11H23V25H5Z M9 11V7A5 5 0 0 1 19 7V11 M14 16V20",
  write:
    "M2 6H26V11A3 3 0 0 0 26 17V22H2V17A3 3 0 0 0 2 11Z M18 6V9M18 13V15M18 19V22",
  release: "M4 10A11 11 0 1 1 4 18 M4 4V10H10 M14 7V14L19 16",
  verify: "M14 2L24 6V14Q22 22 14 26Q6 22 4 14V6Z M9 13L13 17L20 10",
  receipt: "M5 3H23V25L19 22L14 25L9 22L5 25Z M10 9H18 M10 14H16",
  atomic: "M16 2L4 16H13L11 26L24 11H15Z",
};
function Icon({ name }: { name: Block }) {
  return (
    <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
      <path
        d={paths[name]}
        stroke="currentColor"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type Props = {
  steps: Block[];
  checks: Check[];
  initial: number;
  chapter: number;
  edit: (steps: Block[]) => void;
  undo?: () => void;
  save: () => void;
  open: (i: number) => void;
};
type Drag = { x: number; y: number; part: Block; target: string };
export function Flow({
  steps,
  checks,
  initial,
  chapter,
  edit,
  undo,
  save,
  open,
}: Props) {
  const [trial, choose] = useState(initial),
    [pos, seek] = useState(0),
    [paused, pause] = useState(false);
  const [part, pick] = useState<Block | null>(null),
    [slot, inspect] = useState(-1),
    [msg, say] = useState("");
  const [drag, setDrag] = useState<Drag | null>(null),
    pointer = useRef<Drag | null>(null),
    skip = useRef(false);
  const rail = useRef<HTMLDivElement>(null);
  const frames = checks[trial].frames,
    last = frames.length - 1,
    index = Math.min(pos, last),
    frame = frames[index],
    n = steps.length;
  function reset(i = 0, stop = false) {
    seek(i);
    pause(stop);
    pick(null);
    inspect(-1);
    say("");
  }
  useEffect(() => {
    if (paused || drag) return;
    const id = setTimeout(
      () => seek(index === last ? 0 : index + 1),
      index === last ? 3500 : 1250,
    );
    return () => clearTimeout(id);
  }, [index, last, trial, paused, drag, steps]);
  useEffect(() => {
    const el = rail.current;
    if (!el || paused) return;
    const node = el.querySelector<HTMLElement>("[data-now=true]");
    el.scrollTo({
      left:
        index === 0
          ? 0
          : node
            ? node.getBoundingClientRect().left -
              el.getBoundingClientRect().left +
              el.scrollLeft +
              node.offsetWidth / 2 -
              el.clientWidth / 2
            : el.scrollLeft,
      behavior: "smooth",
    });
  }, [index, paused]);
  function connect(k: Block, target: string) {
    const i = Number(target.slice(1)),
      old = steps.indexOf(k),
      a = [...steps];
    if (target.startsWith("s")) {
      if (old >= 0) a[old] = steps[i];
      a[i] = k;
    } else if (target.startsWith("g")) {
      if (old >= 0) a.splice(old, 1);
      a.splice(old >= 0 && old < i ? i - 1 : i, 0, k);
    } else if (target === "bin") {
      if (old < 0) return;
      a.splice(old, 1);
    } else return;
    edit(a);
    reset();
  }
  function visit(i: number) {
    if (part) {
      connect(part, "s" + i);
      return;
    }
    const positions = frames.flatMap((v, j) => (v.position === i ? [j] : []));
    reset(positions.find((j) => j > index) ?? positions[0] ?? last, true);
    inspect(i);
    if (!positions.length) say("Neither request reaches this station.");
  }
  function gesture(k: Block, tap: () => void) {
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (!e.isPrimary || e.button !== 0) return;
        skip.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = { part: k, x: e.clientX, y: e.clientY, target: "" };
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
        const d = pointer.current,
          x = e.clientX,
          y = e.clientY;
        if (!d || (!skip.current && Math.hypot(d.x - x, d.y - y) < 6)) return;
        skip.current = true;
        pointer.current = {
          part: k,
          x,
          y,
          target:
            document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-port]")
              ?.dataset.port ?? "",
        };
        setDrag(pointer.current);
      },
      onPointerUp: () => {
        const d = pointer.current;
        pointer.current = null;
        setDrag(null);
        if (d?.target) connect(k, d.target);
      },
      onPointerCancel: () => {
        pointer.current = null;
        setDrag(null);
      },
      onClick: () => {
        if (!skip.current) tap();
        skip.current = false;
      },
    };
  }
  function gap(i: number) {
    return (
      <button
        className="gapPort"
        aria-label={"Insert at " + (i + 1)}
        data-port={"g" + i}
        data-lit={drag?.target === "g" + i}
        onClick={() =>
          part
            ? connect(part, "g" + i)
            : say("Pick a component first, then tap a gap.")
        }
      >
        +
      </button>
    );
  }
  const left = (i: number) => (100 * (i + 1.5)) / (n + 2) + "%";
  const history = frames.slice(0, index + 1).reverse();
  const conflict = frame.claims.filter((c) => c.startsWith("A12")).length > 1;
  return (
    <article className="flowGame">
      <div className="flowRow">
        {checks.map((v, i) => (
          <button
            key={i}
            aria-pressed={trial === i}
            onClick={() => {
              choose(i);
              reset();
            }}
          >
            {v.pass ? "✓" : "◇"} {v.title}
          </button>
        ))}
        <small>
          {checks.filter((c) => c.pass).length}/{checks.length} verified
        </small>
      </div>
      <div className="simMap">
        <div ref={rail} className="rail">
          <div style={{ minWidth: n <= 2 ? 300 : n * 155 + 175 }}>
            <div
              className="chain"
              style={{ gridTemplateColumns: "repeat(" + (n + 2) + ",1fr)" }}
            >
              <div>IN{gap(0)}</div>
              {steps.map((k, i) => (
                <div key={k}>
                  <button
                    className="station"
                    data-port={"s" + i}
                    data-lit={slot === i || drag?.target === "s" + i}
                    data-now={frame.position === i}
                    {...gesture(k, () => visit(i))}
                  >
                    <b>
                      <Icon name={k} />
                    </b>
                    {blocks[k][0]}
                  </button>
                  {gap(i + 1)}
                </div>
              ))}
              <div>OUT</div>
            </div>
            {[0, 1].map((lane) => {
              const v = history.find((x) => x.lane === lane),
                result = v?.outcome;
              const x =
                v &&
                v !== frame &&
                v.outcome !== "waiting" &&
                result !== "stopped"
                  ? n
                  : (v?.position ?? -1);
              const name = lane === 0 ? "Asha" : trial === 3 ? "Retry" : "Dev";
              const status = v?.fault
                ? "Conflict"
                : result === "ticket"
                  ? "Ticket"
                  : result === "stopped"
                    ? "Stopped"
                    : result === "receipt"
                      ? "Restored"
                      : lane && trial === 1
                        ? "B07"
                        : "A12";
              return (
                <div className={"buyer lane" + lane} key={lane}>
                  <div style={{ width: left(x) }} />
                  {Array.from({ length: n + 2 }, (_, i) => (
                    <i key={i} style={{ left: left(i - 1) }} />
                  ))}
                  <span
                    style={{
                      left: left(x),
                      background: v?.fault ? "#ff8578" : undefined,
                    }}
                  >
                    {name} <b>{status}</b>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="ledger">
          Seat ledger{" "}
          {(trial === 1 ? ["A12", "B07"] : ["A12"]).map((id) => (
            <strong
              key={id}
              style={{ color: conflict ? "#ff958b" : "#94edd1" }}
            >
              {id} ·{" "}
              {frame.claims
                .filter((c) => c.startsWith(id))
                .map((c) => c.slice(6))
                .join(" + ") ||
                (frame.holds[id] ? "held / " + frame.holds[id] : "available")}
            </strong>
          ))}{" "}
          {conflict && "Double booking"}
        </div>
        <div className="scrub">
          <button
            aria-label={paused ? "Play" : "Pause"}
            onClick={() => reset(paused && index === last ? 0 : index, !paused)}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
          <button aria-label="Replay" onClick={() => reset()}>
            ↺
          </button>
          {frames.map((v, i) => (
            <button
              key={i}
              aria-label={"Event " + (i + 1) + " " + v.event}
              title={v.event}
              aria-current={i === index}
              style={{
                background:
                  i > index ? "#564669" : v.fault ? "#ff887a" : "#84dec0",
              }}
              onClick={() => reset(i, true)}
            />
          ))}
          <small>
            {index + 1}/{last + 1}
          </small>
        </div>
      </div>
      <div className="storyLine">
        <Venue level={chapter} frame={frame} />
        <div>
          <small>{frame.event}</small>
          <p>
            {msg ||
              (part
                ? blocks[part][1] + " Pick a station or gap."
                : frame.detail +
                  (slot >= 0 ? " " + blocks[steps[slot]][1] : ""))}
          </p>
        </div>
        {slot >= 0 && (
          <button onClick={() => connect(steps[slot], "bin")}>Remove</button>
        )}
      </div>
      <div className="toolsGrid">
        {(
          [
            "inspect",
            "hold",
            "write",
            "release",
            "verify",
            "receipt",
            "atomic",
          ] as Block[]
        ).map((k) => (
          <button
            key={k}
            className="partTool"
            aria-pressed={part === k}
            title={blocks[k][1]}
            {...gesture(k, () => {
              if (slot >= 0) {
                connect(k, "s" + slot);
                return;
              }
              pause(true);
              pick(part === k ? null : k);
              say("");
            })}
          >
            <b>
              <Icon name={k} />
            </b>
            {blocks[k][0]}
            <small>
              {steps.includes(k) ? "Installed" : "$" + blocks[k][2]}
            </small>
          </button>
        ))}
      </div>
      <div className="flowRow">
        <span data-port="bin" data-lit={drag?.target === "bin"}>
          {drag
            ? "Drop here to remove"
            : "Drag a part onto a station or +. Tap a station to inspect."}
        </span>
        <button
          disabled={!undo}
          onClick={() => {
            undo?.();
            reset();
          }}
        >
          Undo
        </button>
        <button
          onClick={() => {
            save();
            say("Blueprint saved in Portfolio.");
          }}
        >
          Save
        </button>
        <button className="gold" onClick={() => open(3)}>
          Servers →
        </button>
      </div>
      {drag && (
        <div className="carry" style={{ top: drag.y, left: drag.x }}>
          {blocks[drag.part][0]}
        </div>
      )}
    </article>
  );
}
type SimProps = {
  p: Plan;
  run: ReturnType<typeof evaluate>;
  ch: number;
  change: (patch: Partial<Plan>) => void;
};
export function Launch({ p, run, ch, change }: SimProps) {
  const [wave, tick] = useState(0),
    [playing, play] = useState(true);
  const count = run.waves.length;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => tick((i) => (i + 1) % count), 1900);
    return () => clearInterval(id);
  }, [playing, count]);
  const w = run.waves[wave],
    db = p.cache ? 16 : 6;
  return (
    <>
      <p>
        Tap the queue, apps or database to change capacity. Choose a wave to
        pause.
      </p>
      <div className="simMap">
        <b>
          Wave {wave + 1} · {w.incoming} arrivals +{" "}
          {run.waves[wave - 1]?.backlog || 0} waiting → {w.served} served ·{" "}
          {w.backlog} waiting · {w.drop} lost
        </b>
        <div className="racks">
          <section>
            Queue
            {[0, 4, 8, 12].map((q) => (
              <button
                key={q}
                aria-pressed={p.queue === q}
                onClick={() => change({ queue: q })}
              >
                {q ? q + " slots" : "Bypass"}
              </button>
            ))}
            <small>$8 / slot</small>
          </section>
          <section>
            Apps
            {[1, 2, 3, 4].map((a) => (
              <button
                key={a}
                aria-label={a + " active apps"}
                aria-pressed={p.apps >= a}
                onClick={() =>
                  change({ apps: a === p.apps && a > 1 ? a - 1 : a })
                }
              >
                {a <= p.apps
                  ? "App " +
                    a +
                    " · " +
                    Math.min(4, Math.max(0, w.served - (a - 1) * 4)) +
                    "/4"
                  : "＋ " + a}
              </button>
            ))}
            <small>$80 / app</small>
          </section>
          <section>
            Database
            <button
              onClick={() => change({ cache: !p.cache })}
              aria-pressed={p.cache}
            >
              Cache {p.cache ? "on" : "off"}
              <br />
              {w.served} / {db}
            </button>
            <small>$140 cache</small>
          </section>
        </div>
        <div className="demand">
          {run.waves.map((x, i) => (
            <button
              key={i}
              aria-label={"Wave " + (i + 1)}
              aria-current={wave === i}
              onClick={() => {
                tick(i);
                play(false);
              }}
            >
              {[x.served, x.backlog, x.drop].map((v, j) => (
                <i
                  key={j}
                  style={{
                    height: v * 3 + "px",
                    background: ["#75edc6", "#ffcf76", "#ff8579"][j],
                  }}
                />
              ))}
              <b>{i + 1}</b>
            </button>
          ))}
        </div>
        <div>
          <button onClick={() => play(!playing)}>
            {playing ? "Pause" : "Resume"}
          </button>{" "}
          <span style={{ color: "#75edc6" }}>Served</span> ·{" "}
          <span style={{ color: "#ffcf76" }}>Waiting</span> ·{" "}
          <span style={{ color: "#ff8579" }}>Lost</span>
        </div>
      </div>
      <p>
        {p.apps * 4 > db
          ? "The database limits throughput. Enable the cache to handle 16 per wave."
          : "Each app serves four customers per wave. Fans still waiting at closing leave."}
      </p>
      <b>
        Full run · {run.capacity}/wave · {run.lost} lost · {run.happy}% happy ·
        Goal {briefs[ch].target}% · Cost ${run.cost}
      </b>
    </>
  );
}
export function Schedule({ p, run, ch, change }: SimProps) {
  const { ops, dev, qa, days } = run,
    brief = briefs[ch];
  const end = Math.max(days, brief.days);
  const tasks: [string, number, number][] = [
    ["Build", 0, dev],
    ["Servers", p.hire === "ops" ? 0 : dev, ops],
    ["Test", p.hire === "qa" ? 0 : days - qa, qa],
  ];
  if (p.hire === "qa") tasks.push(["Review", days - 1, 1]);
  return (
    <div className="simMap">
      <p>
        Pick a handover day · Ready on day {days} ·{" "}
        {days > p.days ? days - p.days + " days late" : "On time"}
      </p>
      <div
        className="calendar"
        style={{ gridTemplateColumns: "repeat(" + end + ",1fr)" }}
      >
        {Array.from({ length: end }, (_, i) => (
          <button
            key={i}
            disabled={i < 2 || i >= brief.days}
            aria-label={"Promise day " + (i + 1)}
            aria-pressed={i + 1 === p.days}
            onClick={() => change({ days: i + 1 })}
          >
            {i + 1}
          </button>
        ))}
        {tasks.map(([name, start, len], i) => (
          <span
            key={name}
            style={{
              gridColumn: start + 1 + " / span " + len,
              gridRow: i + 2,
              background: ["#78e9c1", "#8dbbff", "#ffc66e", "#c5a7ed"][i],
            }}
          >
            {name}
          </span>
        ))}
      </div>
      <label>
        Client quote · ${p.fee} / ${brief.cap}
        <input
          aria-label="Client quote"
          type="range"
          min={300}
          max={brief.cap}
          step={50}
          value={p.fee}
          onChange={(e) => change({ fee: +e.target.value })}
        />
      </label>
    </div>
  );
}
