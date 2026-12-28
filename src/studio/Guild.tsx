import { MarketView } from "./MarketView";
import { ProductLab } from "./ProductLab";
import type { Operation } from "./products";
import { useState, useEffect, useRef } from "react";
import type { Plan } from "@/types/studio";
import type { Intent, ResponseData, Seat } from "@/types/room";
import { briefs, evaluate } from "./workshop";
const seats: Seat[] = ["Lead", "Developer", "Operations", "QA"];
export function Guild({
  visible,
  ch,
  draft,
  pull,
  back,
}: {
  visible: boolean;
  ch: number;
  draft: Plan;
  pull: (chapter: number, plan: Plan) => void;
  back: () => void;
}) {
  const [room, update] = useState<ResponseData | null>(null);
  const [code, setCode] = useState(""),
    [role, choose] = useState<Seat>("Lead"),
    [error, warn] = useState("");
  const busy = useRef(false);
  const [revision, base] = useState<number | null>(null);
  const token = room?.token;
  useEffect(() => {
    if (!token) return;
    let live = true;
    const id = setInterval(async () => {
      if (busy.current) return;
      try {
        const response = await fetch("/api/studio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "read", token }),
        });
        const result = await response.json();
        if (!live || busy.current) return;
        if (result.error) {
          warn(result.error);
          update(null);
          return;
        }
        update((old) =>
          old?.token === token &&
          old.product.revision <= result.product.revision &&
          old.revision <= result.revision &&
          (!old.delivered || result.delivered)
            ? result
            : old,
        );
      } catch {
        if (live) warn("Reconnecting to host…");
      }
    }, 2500);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [token]);
  if (!visible) return null;
  async function send(action: Intent, operation?: Operation) {
    if (busy.current) return;
    busy.current = true;
    try {
      const response = await fetch("/api/studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          operation,
          productRevision: room?.product.revision,
          role,
          code,
          token,
          chapter: ch,
          revision,
          plan: draft,
        }),
      });
      const result = await response.json();
      if (result.error) {
        warn(result.error);
        return;
      }
      if (action === "leave") {
        update(null);
        base(null);
      } else {
        update(result);
        if (action !== "product")
          base(action === "join" ? null : result.revision);
      }
      warn("");
    } catch {
      warn("The host is unavailable. Check the LAN connection.");
    } finally {
      busy.current = false;
    }
  }
  const report = room && evaluate(room.plan, room.chapter);
  const current = room && revision === room.revision && ch === room.chapter;
  const same = current && JSON.stringify(room.plan) === JSON.stringify(draft);
  return (
    <>
      {error && (
        <p role="alert" className="failure">
          {error}
        </p>
      )}
      {!room ? (
        <>
          <p>
            Host a friendly match with one to four people per guild. Start the
            web server with ORGBATTLES_LAN=1 on a trusted private network. All
            players open the same host.
          </p>
          <button className="gold" onClick={() => send("create")}>
            Create match · {briefs[ch].name}
          </button>
          <input
            aria-label="Team code"
            placeholder="Team invitation code"
            value={code}
            onChange={(e) => setCode(e.target.value.trim())}
          />
          <div className="row">
            {seats.map((s) => (
              <button
                key={s}
                aria-pressed={role === s}
                onClick={() => choose(s)}
              >
                {s}
              </button>
            ))}
            <button disabled={!code} onClick={() => send("join")}>
              Join team
            </button>
          </div>
        </>
      ) : (
        <>
          <h3>
            {room.side ? "Moonbyte" : "Sunforge"} · {briefs[room.chapter].name}{" "}
            · {room.role}
          </h3>
          <p>
            Invite teammates with <b>{room.code}</b>
            {room.rivalCode && (
              <>
                {" "}
                · Rival invitation <b>{room.rivalCode}</b>
              </>
            )}
            <br />
            In room · {room.members.join(", ")}
          </p>
          <p>
            The lead sets staffing and price and covers empty roles. Developers
            publish logic. Operations publishes capacity. QA pulls the exact
            team draft and verifies before the lead ships.
          </p>
          <div className="metrics">
            <b>Team v{room.revision}</b>
            <span>
              {room.delivered
                ? "Delivered"
                : room.signed
                  ? "Approved"
                  : "Review pending"}
            </span>
            <b>{report?.score}/100</b>
          </div>
          <p>{report?.failures.join(" · ") || "All checks pass."}</p>
          {!room.delivered ? (
            <>
              <p>
                Save your own blueprint first. Pull replaces this chapter’s
                draft. Return here after working at the office desks. Each
                publish clears approval.
              </p>
              <div className="row">
                <button
                  onClick={() => {
                    base(room.revision);
                    pull(room.chapter, room.plan);
                  }}
                >
                  Pull team draft
                </button>
                <button onClick={back}>Work in office</button>
                {room.role !== "QA" && (
                  <button disabled={!current} onClick={() => send("publish")}>
                    Publish my work
                  </button>
                )}
                {(room.role === "QA" ||
                  (room.role === "Lead" && !room.members.includes("QA"))) && (
                  <button
                    disabled={!same || !report?.ok}
                    onClick={() => send("verify")}
                  >
                    Sign off
                  </button>
                )}
                {room.role === "Lead" && (
                  <button
                    disabled={!room.signed || !current}
                    className="gold"
                    onClick={() => send("ship")}
                  >
                    Ship team build
                  </button>
                )}
              </div>
            </>
          ) : (
            <h3>
              {room.rivalScore === undefined
                ? "Delivered. Waiting for rival."
                : `Rival scored ${room.rivalScore} • ${report?.score === room.rivalScore ? "Tie" : (report?.score ?? 0) > room.rivalScore ? "You won" : "Rival won"}`}
            </h3>
          )}
          <details>
            <summary>
              Guild marketplace ·{" "}
              {room.bid !== undefined
                ? "Offer locked"
                : room.rivalReady
                  ? "Rival ready"
                  : "Round " + ((room.product.market.round % 4) + 1)}
            </summary>
            <MarketView
              room={room}
              s={room.product}
              profit={room.delivered ? (report?.profit ?? 0) : 0}
              act={(op) => send("product", op)}
            />
          </details>
          <details>
            <summary>
              Guild product workshop · Month {room.product.month + 1}
            </summary>
            {room.bid !== undefined ? (
              <p>
                Withdraw the offer in Guild marketplace to edit your product.
              </p>
            ) : (
              <ProductLab
                shared
                lead={room.role === "Lead"}
                state={room.product}
                profit={room.delivered ? (report?.profit ?? 0) : 0}
                act={(op) => send("product", op)}
              />
            )}
          </details>
          <section>
            {room.log.map((line, i) => (
              <div key={i}>
                <small>{line}</small>
              </div>
            ))}
          </section>
          <button onClick={() => send("leave")}>Leave seat</button>
        </>
      )}
      <small>
        Keep this tab open. Seats expire after 2 minutes offline. Matches expire
        after an hour of inactivity. Scores here do not issue career invoices.
      </small>
    </>
  );
}
