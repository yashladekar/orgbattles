"use client";
import { useEffect, useState, useRef } from "react";
import type { Plan, Block, StudioSave } from "@/types/studio";
import {
  blocks,
  briefs,
  blankSave,
  deliver,
  evaluate,
  starter,
  decodePlan,
} from "./workshop";
import { restore, saveKey } from "./save";
import { Office, desks } from "./Office";
import { Guild } from "./Guild";
import { Venue } from "./Venue";
import "./studio.css";

const ratings = [
  "Quote",
  "Cost",
  "Delivery",
  "Correctness",
  "Planning",
  "Customers",
];
const stages = [
  "Review the client brief",
  "Repair the booking flow",
  "Replay the failed order",
  "Test launch capacity",
  "Plan the work",
  "Submit for acceptance",
  "View your portfolio",
];
function copy<T>(list: T[], from: number, to: number) {
  const result = list.slice();
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}
export default function Studio({ offline = false }: { offline?: boolean }) {
  const [book, save] = useState<StudioSave>(blankSave);
  const [ch, chapter] = useState(0),
    [desk, show] = useState(-1),
    [intro, read] = useState(false);
  const [trial, choose] = useState(0),
    [pos, seek] = useState(0),
    [playing, play] = useState(false);
  const [undo, history] = useState<Plan[]>([]),
    [hint, explain] = useState(""),
    [alert, warn] = useState("");
  const [rival, compare] = useState<{ ch: number; p: Plan } | null>(null);
  const [link, setLink] = useState("");
  const [revised, revise] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const p = book.drafts[ch],
    brief = briefs[ch],
    run = evaluate(p, ch),
    test = run.checks[trial] ?? run.checks[0];
  const last = test.frames.length - 1,
    frame = test.frames[Math.min(pos, last)];
  const complete = ch < book.portfolio.length;
  const issues = run.checks.findIndex((c) => !c.pass);
  const next = complete
    ? 6
    : !intro
      ? 0
      : issues !== -1
        ? revised
          ? 2
          : 1
        : run.happy < brief.target
          ? 3
          : run.days > p.days
            ? 4
            : 5;
  function store(value: StudioSave) {
    save(value);
    try {
      localStorage.setItem(saveKey, JSON.stringify(value));
    } catch {
      warn("Storage unavailable. Your work will last for this tab only.");
    }
  }
  function open(i: number) {
    show(i);
    setLink("");
    seek(0);
    play(false);
    explain("");
    if (i === 0) read(true);
    if (i === 2) {
      choose(Math.max(0, issues));
      play(true);
      revise(false);
    }
  }
  useEffect(() => {
    let alive = true;
    const init = () => {
      if (!alive) return;
      try {
        const existing = restore(localStorage.getItem(saveKey));
        save(existing);
        chapter(Math.min(existing.portfolio.length, briefs.length - 1));
      } catch {
        warn("Storage unavailable. Keep this tab open.");
      }
      const code = location.hash.split("#duel=")[1];
      if (code)
        try {
          const [index, value] = JSON.parse(decodeURIComponent(code));
          const plan = decodePlan(value, index);
          if (!plan) throw Error();
          compare({ ch: index, p: plan });
          chapter(index);
          show(5);
        } catch {
          warn("Could not open this challenge. Ask for a fresh link.");
        }
    };
    queueMicrotask(init);
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    const el = dialog.current;
    if (desk >= 0 && !el?.open) el?.showModal();
    if (el && desk >= 0) el.scrollTop = 0;
    if (desk < 0) el?.close();
  }, [desk]);
  useEffect(() => {
    if (!playing || pos >= last || desk !== 2) return;
    const timer = setTimeout(() => seek(pos + 1), 950);
    return () => clearTimeout(timer);
  }, [playing, pos, last, desk]);
  function change(patch: Partial<Plan>, record = true) {
    if (record) history([...undo.slice(-24), p]);
    const drafts = book.drafts.slice();
    drafts[ch] = { ...p, ...patch };
    store({ ...book, drafts });
    revise(true);
    setLink("");
  }
  function switchTo(n: number) {
    chapter(n);
    choose(0);
    read(false);
    revise(false);
    history([]);
    open(-1);
  }
  const wallet = book.portfolio.reduce(
    (n, row) => n + evaluate(row.plan, row.chapter).profit,
    0,
  );
  const other = rival?.ch === ch ? evaluate(rival.p, ch) : null;
  const drop = (k: Block, i: number) => {
    const a = p.steps.filter((s) => s !== k);
    a.splice(i, 0, k);
    change({ steps: a });
    explain(blocks[k][1]);
  };
  function control(
    label: string,
    value: number,
    min: number,
    max: number,
    by: number,
    on: (v: number) => void,
  ) {
    return (
      <div className="dial">
        <span>{label}</span>
        <button
          disabled={value <= min}
          aria-label={"Decrease " + label}
          onClick={() => on(value - by)}
        >
          −
        </button>
        <b>{value}</b>
        <button
          disabled={value >= max}
          aria-label={"Increase " + label}
          onClick={() => on(value + by)}
        >
          +
        </button>
      </div>
    );
  }
  const quote = (
    <>
      {control("Quote ($)", p.fee, 300, brief.cap, 50, (v) =>
        change({ fee: v }),
      )}
      {control("Promised days", p.days, 3, brief.days, 1, (v) =>
        change({ days: v }),
      )}
    </>
  );
  const costs = (
    <div className="metrics">
      <span>
        Build + wages <b>${run.cost}</b>
      </span>
      <span>
        Margin <b>${run.profit}</b>
      </span>
      <span>
        Days{" "}
        <b>
          {run.days}/{p.days}
        </b>
      </span>
      <span>
        Happy <b>{run.happy}%</b>
      </span>
    </div>
  );
  const imports = (raw: string) => {
    try {
      const code = raw.includes("#duel=") ? raw.split("#duel=")[1] : raw;
      const [index, v] = JSON.parse(decodeURIComponent(code));
      const plan = decodePlan(v, index);
      if (!plan) throw Error();
      compare({ ch: index, p: plan });
      switchTo(index);
      show(5);
    } catch {
      explain("Invalid challenge. Paste the whole code or link.");
    }
  };
  const share = () => {
    const code = encodeURIComponent(JSON.stringify([ch, p]));
    setLink(offline ? code : location.origin + "/#duel=" + code);
  };
  return (
    <main className="studio">
      <header>
        <div>
          <strong>OrgBattles</strong>
          <small>Founder Studio</small>
        </div>
        <div className="earned">
          <b>${wallet}</b> earned · {book.portfolio.length}/3 clients
        </div>
        <div>
          <button onClick={() => open(6)}>Portfolio</button>
          {!offline && <button onClick={() => open(7)}>Guild match</button>}
          {!offline && <a href="/hq">Guild HQ ↗</a>}
        </div>
      </header>
      {alert && <p role="alert">{alert}</p>}
      <section className="floor">
        <Office
          plan={p}
          open={open}
          next={next}
          completed={book.portfolio.length}
        />
        <div className="mission">
          <span>
            0{ch + 1} / {brief.name}
          </span>
          <b>
            {complete
              ? "Delivered • practice freely"
              : ch > book.portfolio.length
                ? "Sandbox • practice freely"
                : "No timer • drafts autosave"}
          </b>
        </div>
        <div className="dispatch">
          <div>
            <small>{brief.client}</small>
            <p>
              {complete
                ? "Your accepted build is safe. Try another approach or take your next job."
                : !intro
                  ? brief.story
                  : issues !== -1
                    ? run.checks[issues].why
                    : (run.failures[0] ??
                      "All checks green. Review the quote and ship when ready.")}
            </p>
          </div>
          <button className="gold" onClick={() => open(next)}>
            {stages[next]} →
          </button>
        </div>
      </section>
      <nav aria-label="Office desks">
        {desks.map((v, i) => (
          <button key={v} onClick={() => open(i)}>
            {v}
          </button>
        ))}
      </nav>
      <div className="helpKeys">
        Arrow keys or WASD to move · E to use desk · Esc to return
      </div>
      <dialog
        ref={dialog}
        aria-label={desks[desk] ?? "Guild match"}
        onCancel={(e) => {
          e.preventDefault();
          open(-1);
        }}
      >
        <div className="sheet">
          <div className="sheetHead">
            <div>
              <small>
                {brief.name} / {desks[desk] ?? "Teams"}
              </small>
              <h1>
                {
                  [
                    "The request",
                    "Booking workbench",
                    "Replay the incident",
                    "Launch rehearsal",
                    "Staff the project",
                    "Client acceptance",
                    "Career portfolio",
                    "Guild match",
                  ][desk]
                }
              </h1>
            </div>
            <button onClick={() => open(-1)}>Office ×</button>
          </div>
          {desk === 0 && (
            <>
              <h3>{brief.client}</h3>
              <p>{brief.story}</p>
              <div className="metrics">
                <span>
                  Budget <b>${brief.cap}</b>
                </span>
                <span>
                  Deadline <b>{brief.days} days</b>
                </span>
                <span>
                  Target <b>{brief.target}%</b>
                </span>
              </div>
              <p>
                Set a fee and promise. Days measure simulated work. Take as long
                as you like. You can revise the bid until delivery.
              </p>
              {quote}
              <p>
                Pass every customer test, meet your promise and cover costs to
                get paid.
              </p>
              <button className="gold" onClick={() => open(2)}>
                Reproduce the complaint →
              </button>
            </>
          )}
          {desk === 1 && (
            <>
              <p>
                Tap a block to add it. Move it with arrows or drag it onto a
                step. A buyer stops at the first ticket or rejection.
              </p>
              <div className="columns">
                <section>
                  <h3>Parts shelf</h3>
                  {(Object.keys(blocks) as Block[]).map((k) => (
                    <button
                      key={k}
                      draggable
                      onDragStart={(e) =>
                        e.dataTransfer.setData("text/plain", k)
                      }
                      onClick={() => {
                        if (!p.steps.includes(k)) drop(k, p.steps.length);
                        else explain(blocks[k][1]);
                      }}
                      className="part"
                    >
                      {blocks[k][0]}{" "}
                      <span>
                        {p.steps.includes(k) ? "✓" : "$" + blocks[k][2]}
                      </span>
                    </button>
                  ))}
                </section>
                <section>
                  <h3>Run from top to bottom</h3>
                  {p.steps.map((k, i) => (
                    <div
                      className="step"
                      key={k}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        const v = e.dataTransfer.getData("text/plain") as Block;
                        if (Object.hasOwn(blocks, v)) drop(v, i);
                      }}
                    >
                      <button onClick={() => explain(blocks[k][1])}>
                        {i + 1}. {blocks[k][0]}
                      </button>
                      <button
                        aria-label={"Move up " + k}
                        disabled={!i}
                        onClick={() =>
                          change({ steps: copy(p.steps, i, i - 1) })
                        }
                      >
                        ↑
                      </button>
                      <button
                        aria-label={"Move down " + k}
                        disabled={i === p.steps.length - 1}
                        onClick={() =>
                          change({ steps: copy(p.steps, i, i + 1) })
                        }
                      >
                        ↓
                      </button>
                      <button
                        aria-label={"Remove " + k}
                        onClick={() =>
                          change({ steps: p.steps.filter((x) => x !== k) })
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <p aria-live="polite">
                    {hint ||
                      "A lookup only reads. What if both buyers see the same seat free?"}
                  </p>
                  <button
                    disabled={!undo.length}
                    onClick={() => {
                      change(undo[undo.length - 1], false);
                      history(undo.slice(0, -1));
                      explain("");
                    }}
                  >
                    Undo
                  </button>
                  <button
                    onClick={() => {
                      store({
                        ...book,
                        templates: [p, ...book.templates].slice(0, 8),
                      });
                      explain(
                        "Saved to your portfolio. Reuse the build on another project.",
                      );
                    }}
                  >
                    Save blueprint
                  </button>
                </section>
              </div>
              <button className="gold" onClick={() => open(2)}>
                Run customer tests →
              </button>
            </>
          )}
          {desk === 2 && (
            <>
              <div className="row">
                {run.checks.map((v, i) => (
                  <button
                    key={i}
                    aria-pressed={trial === i}
                    onClick={() => {
                      choose(i);
                      seek(0);
                      play(true);
                    }}
                  >
                    {v.pass ? "✓" : "!"} {v.title}
                  </button>
                ))}
              </div>
              <div className="columns">
                <Venue frame={frame} level={ch} />
                <section>
                  <small>
                    Event {pos + 1} of {last + 1}
                  </small>
                  <h3>{frame.event}</h3>
                  <div className="trace">
                    {p.steps.map((key, index) => (
                      <span
                        key={key}
                        className={index === frame.position ? "lit" : ""}
                      >
                        {index + 1}. {blocks[key][0]}
                      </span>
                    ))}
                  </div>
                  <p
                    className={frame.fault ? "failure" : ""}
                    aria-live="polite"
                  >
                    {frame.detail}
                  </p>
                  <div className="row">
                    <button
                      disabled={!pos}
                      onClick={() => {
                        play(false);
                        seek(pos - 1);
                      }}
                    >
                      Back
                    </button>
                    <button
                      onClick={() => {
                        if (pos === last) seek(0);
                        play(!playing || pos === last);
                      }}
                    >
                      {pos === last ? "Replay" : playing ? "Pause" : "Play"}
                    </button>
                    <button
                      disabled={pos === last}
                      onClick={() => {
                        play(false);
                        seek(pos + 1);
                      }}
                    >
                      Step
                    </button>
                  </div>
                </section>
              </div>
              <p>{test.why}</p>
              {pos === last && (
                <aside className="lesson">
                  {
                    [
                      "Concurrency · A check can become stale while another buyer is acting. Store the claim before issuing, or perform both actions together.",
                      "Lock scope · Protect the seat being sold. A lock on every seat would slow down unrelated customers.",
                      "Expiry · A hold should not keep a seat forever after the customer leaves checkout.",
                      "Idempotency · A second attempt at the same order should return its receipt. A different order for the same seat should still be refused.",
                      "Authorization · Check eligibility before changing shared state. Even a temporary hold can deny another customer a seat.",
                    ][trial]
                  }
                </aside>
              )}
              <div className="row">
                <button className="gold" onClick={() => open(1)}>
                  Edit workflow
                </button>
                <button onClick={() => open(3)}>Load test →</button>
              </div>
            </>
          )}
          {desk === 3 && (
            <>
              <p>
                Each app serves 4 requests per wave. The shared database handles
                6, or 16 with a read cache. A queue carries waiting fans into
                the next wave. Unsold requests at closing are lost.
              </p>
              <svg
                viewBox="0 0 660 126"
                className="topology"
                aria-label="Requests crossing the waiting room, apps and shared database"
              >
                <rect
                  x="10"
                  y="42"
                  width="145"
                  height="42"
                  rx="9"
                  fill="#44375d"
                />
                <text x="82" y="68">
                  {p.queue ? p.queue + " waiting slots" : "No waiting room"}
                </text>
                {Array.from({ length: p.apps }, (_, i) => {
                  const y = 63 + (i - (p.apps - 1) / 2) * 31;
                  return (
                    <g key={i}>
                      <path
                        d={`M155 63 C200 63 207 ${y} 253 ${y} M367 ${y} C415 ${y} 427 63 480 63`}
                        fill="none"
                        stroke="#85d4ba"
                        strokeWidth="3"
                        strokeDasharray="7 5"
                        className="streams"
                      />
                      <rect
                        x="253"
                        y={y - 13}
                        width="114"
                        height="26"
                        rx="6"
                        fill="#205956"
                      />
                      <text x="310" y={y + 5}>
                        App {i + 1} · 4
                      </text>
                    </g>
                  );
                })}
                <rect
                  x="480"
                  y="42"
                  width="170"
                  height="42"
                  rx="9"
                  fill={p.apps * 4 > (p.cache ? 16 : 6) ? "#9e4849" : "#44375d"}
                />
                <text x="565" y="68">
                  {p.cache ? "DB + cache · 16" : "Database · 6"}
                </text>
              </svg>
              <div className="columns">
                <section>
                  {control("Apps · $80 each", p.apps, 1, 4, 1, (v) =>
                    change({ apps: v }),
                  )}
                  {control("Queue · $8 per slot", p.queue, 0, 12, 4, (v) =>
                    change({ queue: v }),
                  )}
                  <button
                    aria-pressed={p.cache}
                    onClick={() => change({ cache: !p.cache })}
                  >
                    Read cache $140 · {p.cache ? "On" : "Off"}
                  </button>
                  <p>
                    {run.capacity}/wave · {run.lost} lost · {run.happy}% happy
                    <br />
                    Client target {brief.target}%
                  </p>
                </section>
                <section>
                  <small>Served / waiting / lost</small>
                  {run.waves.map((w, i) => (
                    <div className="wave" key={i}>
                      {i + 1}
                      <div>
                        {[w.served, w.backlog, w.drop].map((v, j) => (
                          <i
                            key={j}
                            style={{
                              width: v * 5 + "%",
                              background: ["#68d7b5", "#f8be64", "#ff837b"][j],
                            }}
                          />
                        ))}
                      </div>
                      {w.served} / {w.backlog} / {w.drop}
                    </div>
                  ))}
                </section>
              </div>
              <p>
                {p.apps * 4 > (p.cache ? 16 : 6)
                  ? "The database limits throughput. More apps alone cannot increase it."
                  : "The app tier sets your maximum throughput."}
              </p>
              <button className="gold" onClick={() => open(4)}>
                Plan staffing →
              </button>
            </>
          )}
          {desk === 4 && (
            <>
              <p>
                Without help you build, provision and test in sequence. Hire one
                specialist for $185 to run work in parallel. Nothing is billed
                until the client accepts.
              </p>
              <div className="row">
                {(["solo", "ops", "qa"] as const).map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={p.hire === v}
                    onClick={() => change({ hire: v })}
                  >
                    {["Solo", "Operations", "QA engineer"][i]} ·{" "}
                    {evaluate({ ...p, hire: v }, ch).days} days
                  </button>
                ))}
              </div>
              <p>
                Build {run.dev}d · Infrastructure {run.ops}d · Testing {run.qa}d
              </p>
              <p>
                {p.hire === "ops"
                  ? "Operations provisions the venue during development. Testing follows both."
                  : p.hire === "qa"
                    ? "QA prepares cases while you build and provision. Allow one day for final verification."
                    : "Each step waits for the previous one."}
              </p>
              {quote}
              {costs}
              <button className="gold" onClick={() => open(5)}>
                Review delivery →
              </button>
            </>
          )}
          {desk === 5 && (
            <>
              {costs}
              <details>
                <summary>Why this score?</summary>
                <p>
                  Each project starts with $90 in setup costs. Your parts,
                  capacity and staff add to that total. The quote rewards a
                  discount against the client’s ceiling. Cost rewards an
                  efficient build. Delivery rewards fewer simulated days.
                  Planning rewards a promise close to your actual schedule.
                  Correctness counts passing cases. Customers measures demand
                  served. All checks must pass before you earn points.
                </p>
                {other && (
                  <p>
                    Rival build · ${other.cost} cost · {other.days} days ·{" "}
                    {other.happy}% happy ·{" "}
                    {other.failures.join(", ") || "All checks passed"}
                  </p>
                )}
              </details>
              <p>{run.ok ? "Ready to ship." : run.failures.join(" • ")}</p>
              <div className="row">
                {ratings.map((v, i) => (
                  <small key={i}>
                    {v} {run.points[i]}/{i === 5 ? 25 : 15}
                  </small>
                ))}
              </div>
              <h3>
                {run.score}/100 {other && " · Rival " + other.score + "/100"}
              </h3>
              <p>
                {other
                  ? other.score === run.score
                    ? "Level score. Try a leaner plan."
                    : other.score > run.score
                      ? "Rival leads. Compare costs and customer experience."
                      : "Your design leads."
                  : "Unaccepted work scores zero. Delivery pays once per chapter. Practice as often as you want."}
              </p>
              <div className="row">
                <button onClick={() => open(2)}>QA</button>
                <button onClick={() => open(3)}>Capacity</button>
                <button onClick={() => open(4)}>Staff & quote</button>
                {ch === book.portfolio.length ? (
                  <button
                    className="gold"
                    disabled={!run.ok}
                    onClick={() => {
                      store(deliver(book, ch, p));
                      open(6);
                    }}
                  >
                    Deliver · Earn ${run.profit}
                  </button>
                ) : (
                  <button onClick={() => open(6)}>Portfolio</button>
                )}
              </div>
              <div className="row">
                <button onClick={share}>Share build / challenge</button>
                <button
                  onClick={() => {
                    const raw = prompt("Paste a studio link or challenge code");
                    if (raw) imports(raw);
                  }}
                >
                  Open challenge
                </button>
                {other && rival && (
                  <button
                    onClick={() => {
                      change(rival.p);
                      open(1);
                    }}
                  >
                    Fork rival design
                  </button>
                )}
              </div>
              {link && (
                <>
                  <p>
                    Copy this {offline ? "code" : "link"} for another player to
                    compare or improve your design. Includes your build and bid
                    only.
                  </p>
                  <input
                    readOnly
                    value={link}
                    aria-label="Challenge"
                    onFocus={(e) => e.target.select()}
                  />
                </>
              )}
              <p>{hint}</p>
            </>
          )}
          {desk === 6 && (
            <>
              <p>
                ${wallet} earned · {book.portfolio.length} signed deliveries.
                Replay any chapter freely. Only the next unsigned client can
                pay.
              </p>
              {briefs.map((b, i) => {
                const row = book.portfolio[i],
                  result = row && evaluate(row.plan, i);
                return (
                  <div key={i} className="project">
                    <div>
                      <h3>{b.name}</h3>
                      <small>
                        {result
                          ? `$${result.profit} earned · ${result.happy}% happy · ${result.score} pts`
                          : i === book.portfolio.length
                            ? "Next contract"
                            : "Practice only"}
                      </small>
                    </div>
                    <button onClick={() => switchTo(i)}>
                      {row
                        ? "Practice"
                        : i === book.portfolio.length
                          ? "Start job"
                          : "Sandbox"}
                    </button>
                    {row && (
                      <button
                        onClick={() => {
                          change({ steps: row.plan.steps });
                          open(1);
                        }}
                      >
                        Reuse steps
                      </button>
                    )}
                  </div>
                );
              })}
              <h3>Blueprints · {book.templates.length}/8</h3>
              {book.templates.length === 0 && (
                <p>
                  Save a blueprint at the build desk. Your last eight designs
                  stay in this browser.
                </p>
              )}
              {book.templates.map((v, i) => (
                <button
                  key={i}
                  onClick={() => {
                    change({ ...v, fee: p.fee, days: p.days });
                    open(1);
                  }}
                >
                  #{i + 1} · {v.steps.map((k) => blocks[k][0]).join(" → ")} ·{" "}
                  {v.apps} apps
                </button>
              ))}
              <button
                onClick={() => {
                  change(starter(ch));
                  open(1);
                }}
              >
                Reset current draft
              </button>
            </>
          )}
          {!offline && (
            <Guild
              visible={desk === 7}
              ch={ch}
              draft={p}
              back={() => open(-1)}
              pull={(index, plan) => {
                const drafts = book.drafts.slice();
                drafts[index] = plan;
                store({ ...book, drafts });
                switchTo(index);
              }}
            />
          )}
        </div>
      </dialog>
    </main>
  );
}
