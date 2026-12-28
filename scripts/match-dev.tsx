import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createMatchmaker } from "../src/studio/matchmaker";
import { briefs, evaluate } from "../src/studio/workshop";
import { Flow, Launch, Schedule } from "../src/studio/Flow";
import { MarketView } from "../src/studio/MarketView";
import { ProductLab } from "../src/studio/ProductLab";
import type { Plan } from "../src/types/studio";
import type { ResponseData } from "../src/types/room";
import "../src/studio/studio.css";
import "../src/studio/flow.css";
import "../src/studio/market.css";
import "./match-dev.css";

const names = ["Sunforge", "Moonbyte"];
function Tower({ side }: { side: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 180 128">
      <path fill="#151329" d="M4 87L93 45 175 85 87 126Z" />
      <path fill={side ? "#9f4d60" : "#286782"} d="M18 43L90 76V115L18 82Z" />
      <path fill="#363053" d="M90 76L161 43V82L90 115Z" />
      <path fill="currentColor" d="M13 40L90 5 166 40V47L90 83 13 47Z" />
      <path fill="#3a3357" d="M28 40L90 12 151 40 90 69Z" />
      <g transform="translate(28 58) skewY(25)">
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={i}
            x={i * 14}
            y="0"
            width="9"
            height="19"
            fill={i === side ? "#ffcf73" : "currentColor"}
          />
        ))}
      </g>
      <g transform="translate(103 83) skewY(-25)">
        <path d="M0 0H44V21H0Z" fill="#ffd589" />
        <path d="M22 0V21M-3 0H47" stroke="#644065" strokeWidth="4" />
      </g>
      <text
        x="90"
        y="47"
        textAnchor="middle"
        fontWeight="bold"
        fontSize="21"
        fill="currentColor"
      >
        {side ? "MB" : "SF"}
      </text>
    </svg>
  );
}
function Session() {
  const [queue] = useState(() => createMatchmaker());
  const [ch, chapter] = useState(0),
    [waiting, wait] = useState<number | null>(null);
  const [firstGuild, setFirstGuild] = useState(0);
  const [rooms, setRooms] = useState<ResponseData[]>([]),
    [who, select] = useState(2),
    [page, show] = useState(0);
  const [drafts, setDrafts] = useState<Plan[]>([]),
    [saved, save] = useState<Record<number, Plan>>({});
  const [notice, say] = useState("");
  const [edits, history] = useState<Plan[]>([]);
  const room = rooms[who],
    p = drafts[who];
  const dev = who === 2,
    brief = briefs[ch];
  function sync(list: ResponseData[]) {
    setRooms(list.map((r) => queue.play({ action: "read", token: r.token })));
  }
  useEffect(() => {
    const id = setInterval(() => {
      try {
        if (waiting !== null) queue.find(names[waiting], ch);
        if (rooms.length)
          setRooms(
            rooms.map((r) => queue.play({ action: "read", token: r.token })),
          );
      } catch {
        say("The local seats expired. Reset the session to pair again.");
      }
    }, 8000);
    return () => clearInterval(id);
  }, [queue, rooms, waiting, ch]);
  function search(i: number) {
    if (waiting === i) {
      queue.cancel(names[i]);
      wait(null);
      return;
    }
    const matched = queue.find(names[i], ch);
    if (!matched) {
      wait(i);
      return;
    }
    const first = queue.find(names[1 - i], ch)!;
    const developer = queue.play({
      action: "join",
      role: "Developer",
      code: first.code,
    });
    setFirstGuild(1 - i);
    const seats = [first, matched, developer];
    setDrafts(seats.map((r) => r.plan));
    sync(seats);
    wait(null);
  }
  function switchSeat(i: number) {
    select(i);
    show(0);
    history([]);
    say("");
  }
  function edit(patch: Partial<Plan>, record = true) {
    if (record) history([...edits.slice(-19), p]);
    setDrafts(drafts.map((v, i) => (i === who ? { ...v, ...patch } : v)));
    say("");
  }
  function publish(action: "publish" | "verify" | "ship") {
    try {
      const updated = queue.play({
        action,
        token: room.token,
        revision: room.revision,
        plan: p,
      });
      sync(rooms);
      setDrafts(
        drafts.map((v, i) => {
          if (i === who) return updated.plan;
          if (rooms[i].side !== room.side) return v;
          return dev
            ? { ...v, steps: updated.plan.steps }
            : { ...updated.plan, steps: v.steps };
        }),
      );
      history([]);
      say(updated.log[0]);
    } catch (e) {
      say((e as Error).message);
    }
  }
  if (!room)
    return (
      <div className="lobby">
        <small>01　/　PROJECT</small>
        <div className="row">
          {briefs.map((b, i) => (
            <button
              key={i}
              disabled={waiting !== null}
              aria-pressed={i === ch}
              onClick={() => chapter(i)}
            >
              {b.name}
            </button>
          ))}
        </div>
        <p>{brief.story}</p>
        <div className="duo">
          {names.map((name, i) => (
            <section key={name} data-wait={waiting === i}>
              <Tower side={i} />
              <h2>{name}</h2>
              <small>
                {waiting === i ? "Searching for a rival…" : "Lead ready"}
              </small>
              <button
                className={waiting === i ? "" : "gold"}
                onClick={() => search(i)}
              >
                {waiting === i ? "Cancel search" : "Find rival"} · {name}
              </button>
            </section>
          ))}
        </div>
        <p role="status">
          {waiting === null
            ? "Start a search on either side. Then start the second search to pair the leads."
            : "Queue active. Start the other search to match on " +
              brief.name +
              "."}
        </p>
        <p>
          The first guild gets a Developer seat. You control all three seats in
          one browser. Reset clears this session.
        </p>
      </div>
    );
  const run = evaluate(p, ch),
    team = evaluate(room.plan, ch);
  const productProps = {
    state: room.product,
    profit: room.delivered ? team.profit : 0,
    lead: !dev,
    shared: true,
    act: (operation: import("../src/studio/products").Operation) => {
      try {
        queue.play({
          action: "product",
          token: room.token,
          productRevision: room.product.revision,
          operation,
        });
        sync(rooms);
        say("");
      } catch (e) {
        say((e as Error).message);
      }
    },
  };
  const joined = room.members.includes("Developer");
  const label = room.delivered
    ? "Delivered"
    : room.signed
      ? "QA signed"
      : team.ok
        ? "Ready for QA"
        : "Needs work";
  return (
    <>
      <div className="marketTop">
        <small>PAIRED　/　{brief.name}</small>
        <b>
          {names[0]} vs {names[1]}
        </b>
      </div>
      <div className="row">
        {rooms.map((r, i) => (
          <button
            key={i}
            aria-pressed={who === i}
            onClick={() => switchSeat(i)}
          >
            {names[r.side ^ firstGuild]} · {r.role}
          </button>
        ))}
      </div>
      <div className="marketTop">
        <b>
          {names[room.side ^ firstGuild]} · v{room.revision} · {label}
        </b>
        <small>
          {room.rivalScore !== undefined
            ? "Final score " + team.score + " vs " + room.rivalScore
            : room.rivalDelivered
              ? "Rival delivered"
              : "Rival working"}
        </small>
      </div>
      <div className="row">
        {["Workflow", "Capacity", "Schedule", "Product", "Market"].map(
          (v, i) => (
            <button
              key={i}
              aria-pressed={page === i}
              disabled={dev && (i === 1 || i === 2)}
              onClick={() => {
                show(i);
                say("");
              }}
            >
              {v}
            </button>
          ),
        )}
      </div>
      {notice && <small role="status">{notice}</small>}
      {page < 3 && (
        <>
          <div className="simMap">
            <p>
              {room.delivered
                ? room.rivalScore === undefined
                  ? "Waiting for the other guild. Switch seats to deliver its project."
                  : team.score === room.rivalScore
                    ? "Draw"
                    : team.score > room.rivalScore
                      ? "Your guild won"
                      : "Rival guild won"
                : dev
                  ? "Repair the live booking flow and publish. Switch to your lead for approval."
                  : joined
                    ? "Your Developer owns the booking flow. Review the shared build and approve it when ready."
                    : "You cover the vacant roles. Repair and publish your build before approval."}
            </p>
            <div className="marketTop">
              <span>
                Shared build · {team.failures.join(" · ") || "All checks pass"}
              </span>
              {!room.delivered && (
                <div className="row">
                  <button onClick={() => publish("publish")}>
                    {dev ? "Publish workflow" : "Publish plan"}
                  </button>
                  {!dev && (
                    <>
                      <button
                        disabled={!team.ok || room.signed}
                        onClick={() => publish("verify")}
                      >
                        Sign off
                      </button>
                      <button
                        className="gold"
                        disabled={!room.signed}
                        onClick={() => publish("ship")}
                      >
                        Deliver
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
          {!room.delivered && (
            <>
              {page === 0 &&
                (joined && !dev ? (
                  <p>
                    Published steps · {room.plan.steps.join(" → ")}　
                    <button onClick={() => switchSeat(2)}>
                      Go to Developer
                    </button>
                  </p>
                ) : (
                  <>
                    {saved[who] && (
                      <button onClick={() => edit(saved[who])}>
                        Restore saved blueprint
                      </button>
                    )}
                    <div className={dev ? "devOnly" : ""}>
                      <Flow
                        key={who}
                        steps={p.steps}
                        checks={run.checks}
                        initial={Math.max(
                          0,
                          run.checks.findIndex((c) => !c.pass),
                        )}
                        chapter={ch}
                        edit={(steps) => edit({ steps })}
                        undo={
                          edits.length
                            ? () => {
                                edit(edits[edits.length - 1], false);
                                history(edits.slice(0, -1));
                              }
                            : undefined
                        }
                        save={() => save({ ...saved, [who]: p })}
                        open={() => show(1)}
                      />
                    </div>
                  </>
                ))}
              {page === 1 && <Launch p={p} ch={ch} run={run} change={edit} />}
              {page === 2 && <Schedule p={p} ch={ch} run={run} change={edit} />}
            </>
          )}
        </>
      )}
      {page === 3 &&
        (room.bid !== undefined ? (
          <p>Withdraw your offer in Market before editing.</p>
        ) : (
          <ProductLab {...productProps} />
        ))}
      {page === 4 && (
        <MarketView
          key={who}
          room={{ ...room, side: room.side === firstGuild ? 0 : 1 }}
          s={room.product}
          profit={productProps.profit}
          act={productProps.act}
        />
      )}
    </>
  );
}
function App() {
  const [id, reset] = useState(0);
  return (
    <main className="studio">
      <header>
        <strong>OrgBattles</strong>
        <small>LOCAL DEV　/　MATCHMAKING</small>
        <button onClick={() => reset(id + 1)}>Reset session</button>
      </header>
      <section className="studioScene">
        <div className="sheet">
          <Session key={id} />
        </div>
      </section>
    </main>
  );
}
createRoot(document.getElementById("app")!).render(<App />);
