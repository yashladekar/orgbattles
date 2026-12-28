"use client";
import { useEffect, useState } from "react";
import type { Plan, StudioSave } from "@/types/studio";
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
import { Guide } from "./Guide";
import { Office, desks } from "./Office";
import { Guild } from "./Guild";
import { ProductLab } from "./ProductLab";
import { operate, balance } from "./products";
import { Flow, Launch, Schedule } from "./Flow";
import "./studio.css";
import "./flow.css";
import "./market.css";
import { MarketView } from "./MarketView";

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
export default function Studio({ offline = false }: { offline?: boolean }) {
  const [book, save] = useState<StudioSave>(blankSave);
  const [ch, chapter] = useState(0),
    [desk, show] = useState(-1),
    [intro, read] = useState(false);
  const [undo, history] = useState<Plan[]>([]),
    [hint, explain] = useState(""),
    [alert, warn] = useState("");
  const [rival, compare] = useState<{ ch: number; p: Plan } | null>(null);
  const [link, setLink] = useState("");
  const [revised, revise] = useState(false);
  const p = book.drafts[ch],
    brief = briefs[ch],
    run = evaluate(p, ch);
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
    explain("");
    if (i >= 0 && i <= 2) {
      read(true);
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
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(-1);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [desk]);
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
          <b>${balance(book.product, wallet)}</b> cash · {book.portfolio.length}
          /3 clients
        </div>
        <div>
          <Guide
            area="Founder Studio"
            lessons={[
              [
                "Meet your first client",
                "Read the brief and watch what happens when two customers request the same seat. Follow the highlighted desk to continue. Use Guide to revisit these steps.",
                "Meet client",
                () => open(0),
              ],
              [
                "Build the workflow",
                "Drag components into the workflow. Open Replay to inspect an incident one step at a time, then change the process and try again.",
                "Build flow",
                () => open(1),
              ],
              [
                "Prepare delivery",
                "Test traffic in Servers. Assign handoffs in Team, check your quote and deliver for client acceptance. Portfolio records completed projects.",
                "Test launch",
                () => open(3),
              ],
              [
                "Own a product",
                "Products lets you assemble a service and pay for upkeep. Market lets you compare offers and compete for customers.",
                "See products",
                () => open(8),
              ],
              ...(!offline
                ? [
                    [
                      "Play with others",
                      "Guild match opens team rooms. Guild HQ has its own budget, tower upgrades and battles. Start there with a free load test.",
                      "Guild HQ",
                      () => {
                        document
                          .querySelector<HTMLAnchorElement>(
                            '.studio a[href="/hq"]',
                          )
                          ?.click();
                      },
                    ] as [string, string, string, () => void],
                  ]
                : []),
            ]}
          />
          <button onClick={() => open(9)}>Market</button>
          <button onClick={() => open(8)}>Products</button>
          <button onClick={() => open(6)}>Portfolio</button>
          {!offline && <button onClick={() => open(7)}>Guild match</button>}
          {!offline && <a href="/hq">Guild HQ ↗</a>}
        </div>
      </header>
      {alert && <p role="alert">{alert}</p>}
      {desk < 0 && (
        <>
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
        </>
      )}
      <section hidden={desk < 0} className="studioScene">
        {" "}
        <div className="sheet">
          <div className="sheetHead">
            <div>
              <small>
                {desk === 9
                  ? "Commerce / Market"
                  : desk === 8
                    ? "Studio / Products"
                    : brief.name + " / " + (desks[desk] ?? "Teams")}
              </small>
              <h1>
                {
                  [
                    "Client site",
                    "Live workflow",
                    "Replay the incident",
                    "Launch rehearsal",
                    "Staff the project",
                    "Client acceptance",
                    "Career portfolio",
                    "Guild match",
                    "Product workshop",
                    "Market street",
                  ][desk]
                }
              </h1>
            </div>
            <button onClick={() => open(-1)}>← Office</button>
          </div>
          {desk === 9 && (
            <MarketView
              s={book.product}
              profit={wallet}
              act={(op) =>
                store({ ...book, product: operate(book.product, op, wallet) })
              }
              workshop={() => open(8)}
            />
          )}
          {desk === 8 && (
            <div className="marketTop">
              <small>Compete for customers against Orbit Labs</small>
              <button onClick={() => open(9)}>Visit market →</button>
            </div>
          )}
          {desk === 8 && (
            <ProductLab
              state={book.product}
              profit={wallet}
              act={(op) =>
                store({ ...book, product: operate(book.product, op, wallet) })
              }
            />
          )}
          {desk >= 0 && desk <= 2 && (
            <>
              {desk === 0 && (
                <p>
                  <b>{brief.client}</b> · {brief.story}
                </p>
              )}
              <Flow
                key={desk}
                steps={p.steps}
                checks={run.checks}
                initial={Math.max(0, issues)}
                chapter={ch}
                edit={(steps) => change({ steps })}
                undo={
                  undo.length
                    ? () => {
                        change(undo[undo.length - 1], false);
                        history(undo.slice(0, -1));
                      }
                    : undefined
                }
                save={() =>
                  store({
                    ...book,
                    templates: [p, ...book.templates].slice(0, 8),
                  })
                }
                open={open}
              />
            </>
          )}
          {desk === 3 && (
            <>
              <Launch run={run} p={p} change={change} ch={ch} />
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
              <Schedule p={p} run={run} change={change} ch={ch} />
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
      </section>
    </main>
  );
}
