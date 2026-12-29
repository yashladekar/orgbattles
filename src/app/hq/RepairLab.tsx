import { useState } from "react";
import { cases, initial, measure, type Settings } from "./operations";
import { tickets } from "./incidents";
import { Blueprint } from "./Blueprint";
const key = "orgbattle.repairs.v1";
const menu = [
  ...tickets.map(([name], i) => ({
    name,
    area: ["Routing", "Indexing", "Queues"][i],
    level: ["Easy", "Medium", "Hard"][i],
  })),
  ...cases,
];
function Ops({ id, pass }: { id: number; pass: () => void }) {
  const [crew, assign] = useState([true, false, false, false, false]);
  const [s, set] = useState(initial),
    [hints, reveal] = useState(0),
    [checked, check] = useState(false);
  const { readings, ok, detail } = measure(id, s),
    job = cases[id];
  const update = (patch: Partial<Settings>) => {
    set({ ...s, ...patch });
    check(false);
  };
  const names = [
    ["Disk used", "Space free"],
    ["Checkout", "Search"],
    ["A errors", "B errors"],
  ][id];
  const scale = id === 1 ? 110 : 100;
  const last = readings[6];
  const range = (
    label: string,
    value: number,
    max: number,
    step: number,
    move: (n: number) => void,
  ) => (
    <label>
      {label}
      <input
        type="range"
        aria-label={label}
        min={0}
        max={max}
        step={step}
        value={value}
        onChange={(e) => move(+e.target.value)}
      />
    </label>
  );
  return (
    <div className="ops">
      <p>{job.story}</p>
      <div className="scope">
        <div>
          {names[0]} · {last.a}　
          <span>
            {names[1]} · {last.b}
          </span>
        </div>
        <svg
          role="img"
          aria-label={"Projected load. " + detail}
          viewBox="0 0 480 105"
        >
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M15 ${8 + i * 24}h450`} stroke="#41436a" />
          ))}
          {(["a", "b"] as const).map((k, i) => (
            <polyline
              key={k}
              points={readings
                .map((r, n) =>
                  [15 + n * 75, 80 - (72 * r[k]) / scale].join(","),
                )
                .join(" ")}
              stroke={i ? "#67f5d3" : "#ffc45d"}
              strokeWidth="4"
              strokeDasharray={i ? "8 4" : undefined}
              fill="none"
            />
          ))}
          {readings.map((r, i) => (
            <text
              key={i}
              x={15 + 75 * i}
              y={100}
              textAnchor="middle"
              fontSize="13"
              fill={r.failed ? "#ff9f95" : "#dae4ff"}
            >
              {i}
              {id ? "m" : "h"}
            </text>
          ))}
        </svg>
        <small>{detail}</small>
      </div>
      {id === 0 ? (
        <>
          <div className="opRow">
            <span>Invoices · 60 GB</span>
            <span>Protected</span>
          </div>
          <div className="opRow">
            <span>Old backup · 26 GB</span>
            <button onClick={() => update({ archived: !s.archived })}>
              {s.archived ? "Restore backup" : "Archive backup"}
            </button>
          </div>
          <div className="opRow">
            <span>Logs · {s.rotate ? "12 GB cap" : "12 GB + 4 GB/h"}</span>
            <button onClick={() => update({ rotate: !s.rotate })}>
              {s.rotate ? "Stop rotation" : "Rotate logs"}
            </button>
          </div>
        </>
      ) : id === 1 ? (
        <>
          <p>Each worker handles 6 jobs/min. Tap a worker to switch queues.</p>
          <div className="workers">
            {Array.from({ length: 5 }, (_, i) => (
              <button
                key={i}
                aria-label={"Move worker " + (i + 1)}
                aria-pressed={crew[i]}
                onClick={() => {
                  const next = crew.map((v, n) => (n === i ? !v : v));
                  assign(next);
                  update({ workers: next.filter(Boolean).length });
                }}
              >
                <span>♟</span>
                {crew[i] ? "Checkout" : "Search"}
              </button>
            ))}
          </div>
          <div className="opRow">
            <span>Checkout · 16 in/min</span>
            <strong>{6 * s.workers} capacity</strong>
          </div>
          <div className="opRow">
            <span>Search · 10 in/min</span>
            <strong>{6 * (5 - s.workers)} capacity</strong>
          </div>
        </>
      ) : (
        <>
          <div className="opRow">
            <span>A · v1 · {100 - s.share}/60 requests</span>
            <span>{last.a} errors/min</span>
          </div>
          <div className="opRow">
            <span>
              B · {s.rollback ? "v1" : "v2"} · {s.share}/60 requests
            </span>
            <span>{last.b} errors/min</span>
          </div>
          {range("Traffic to B", s.share, 100, 10, (n) => update({ share: n }))}
          <button
            disabled={!!s.share || s.rollback}
            onClick={() => update({ rollback: true })}
          >
            {s.rollback
              ? "v1 restored"
              : s.share
                ? "Drain B to enable rollback"
                : "Roll back B"}
          </button>
        </>
      )}
      <div className="chips">
        <button
          disabled={hints === 2}
          onClick={() => {
            check(false);
            reveal(hints + 1);
          }}
        >
          Hint {hints}/2
        </button>
        <button
          onClick={() => {
            set(initial);
            assign([true, false, false, false, false]);
            check(false);
            reveal(0);
          }}
        >
          Reset lab
        </button>
        <button
          className="attack"
          onClick={() => {
            check(true);
            if (ok) pass();
          }}
        >
          Check repair
        </button>
      </div>
      {hints > 0 && !checked && <p>{job.hints[hints - 1]}</p>}
      {checked && (
        <p role="status">
          {ok
            ? "✓ Resolved · " + job.lesson
            : "Still failing · " + detail + ". Check the target and try again."}
        </p>
      )}
    </div>
  );
}
export function RepairLab({
  start,
  back,
}: {
  start: number;
  back: () => void;
}) {
  const [id, select] = useState(start);
  const [done, save] = useState(() => {
    try {
      return Number(localStorage.getItem(key)) & 63;
    } catch {
      return 0;
    }
  });
  const count = menu.filter((_, i) => done & (1 << i)).length;
  function pass() {
    const next = done | (1 << id);
    save(next);
    try {
      localStorage.setItem(key, String(next));
    } catch {}
  }
  return (
    <section className="repairDesk">
      <div className="scout">
        <strong>
          {id < 0 ? "Repair lab · " + count + " / 6 solved" : menu[id].name}
        </strong>
        <button onClick={() => (id < 0 ? back() : select(-1))}>
          {id < 0 ? "← Battle" : "All incidents"}
        </button>
      </div>
      {id < 0 ? (
        <>
          <p>
            Pick an incident, investigate the symptoms and check your fix. No
            time limit or HQ costs.
          </p>
          <div className="incidentList">
            {menu.map((item, i) => (
              <button key={item.name} onClick={() => select(i)}>
                <small>
                  {item.area} · {item.level}
                </small>
                <span>{item.name}</span>
                <small>
                  {done & (1 << i)
                    ? "✓ Solved"
                    : i < 3
                      ? "Trace workflow →"
                      : "Inspect system →"}
                </small>
              </button>
            ))}
          </div>
        </>
      ) : id < 3 ? (
        <Blueprint
          key={id}
          lab={id}
          back={() => select(-1)}
          onResolved={pass}
          deploy={() => select(id + 1)}
        />
      ) : (
        <Ops key={id} id={id - 3} pass={pass} />
      )}
    </section>
  );
}
