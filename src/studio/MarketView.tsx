import { useState, type CSSProperties } from "react";
import {
  attendance,
  segment,
  groups,
  offsets,
  count,
  seats,
  merits,
} from "./market";
import {
  balance,
  forecast,
  parts,
  practiceRival,
  type Product,
  type Operation,
} from "./products";
import type { ResponseData } from "@/types/room";
function Shop({ right = false }: { right?: boolean }) {
  const color = right ? "#f69a81" : "#69dfca",
    deep = right ? "#914561" : "#286781";
  return (
    <svg
      viewBox="0 0 200 158"
      aria-hidden="true"
      className={right ? "shop rivalShop" : "shop"}
    >
      <g transform={right ? "translate(200 0) scale(-1 1)" : undefined}>
        <path d="M4 109L104 64 198 109 98 156Z" fill="#100e29" opacity=".6" />
        <path d="M20 51L110 86V144L20 108Z" fill={deep} />
        <path d="M110 86L177 53V111L110 144Z" fill="#393654" />
        <path d="M16 49L86 16 182 51 110 88Z" fill={color} />
        <path d="M30 48L86 23 166 52 110 80Z" fill="#312b4c" />
        <path d="M16 49L110 88 182 51V58L110 95 16 56Z" fill={color} />
        <g transform="translate(31 66) skewY(22)">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <rect x={i * 15} width="10" height="21" fill="#211d39" />
              <rect
                x={i * 15 + 1}
                y="2"
                width="8"
                height="14"
                fill={i % 3 ? "#ffdb94" : color}
              />
            </g>
          ))}
          <path d="M0 30H70" stroke={color} strokeWidth="3" />
        </g>
        <g transform="translate(121 96) skewY(-27)">
          <rect width="43" height="32" fill="#201b32" />
          <rect x="5" y="5" width="15" height="26" fill="#ffdc94" />
          <rect x="23" y="5" width="15" height="26" fill="#ebae73" />
          <rect x="-6" y="-5" width="56" height="8" fill={color} />
        </g>
        <path d="M64 39V21L91 9 123 22V42L94 55Z" fill={deep} />
        <path d="M64 21L91 8 123 21 94 34Z" fill={color} />
        <path d="M70 30L87 38M99 39L117 30" stroke="#ffda8b" strokeWidth="4" />
      </g>
    </svg>
  );
}
const tips = [
  "A lower price for the category appeals to budget buyers.",
  "Extra servers add capacity and reassure buyers about uptime.",
  "Mobile access and automatic reports attract feature buyers.",
  "A help desk attracts customers who need onboarding.",
];
export function MarketView({
  s,
  profit,
  act,
  room,
  workshop,
}: {
  s: Product;
  profit: number;
  act: (op: Operation) => void;
  room?: ResponseData;
  workshop?: () => void;
}) {
  const [focus, highlight] = useState(-1);
  const [tier, price] = useState(1),
    [prep, prepare] = useState(-1),
    [play, replay] = useState(0);
  const m = s.market,
    f = forecast(s),
    cash = balance(s, profit);
  const locked = room?.bid !== undefined,
    lead = !room || room.role === "Lead";
  const result = prep === m.round || locked ? undefined : m.last;
  const r = m.round - Number(!!result),
    season = Math.floor(r / 4) + 1;
  const selected = room?.bid ?? tier;
  const mine = result?.mine ?? {
    ids: s.draft,
    price: f.price + offsets[selected],
    cost: f.care,
  };
  const opponent = result?.other ?? (!room ? practiceRival(r) : null);
  const us = room ? (room.side ? "Moonbyte" : "Sunforge") : "Your studio",
    them = room ? (room.side ? "Sunforge" : "Moonbyte") : "Orbit Labs";
  const votes = result?.votes ?? "",
    won = count(votes, "A"),
    lost = count(votes, "B"),
    waiting = count(votes, "-");
  const total = attendance(r),
    net = won * mine.price - mine.cost;
  const final = !!result && m.round % 4 === 0;
  const leadBy = m.won - m.lost || m.net - m.rivalNet;
  const winner =
    leadBy === 0
      ? "Season tied"
      : leadBy > 0
        ? "You won the season"
        : them + " won the season";
  const all = Array.from({ length: total }, (_, i) => i);
  const chosen = focus < 0 ? all : all.filter((i) => segment(i, r) === focus);
  const selectedVotes = chosen.map((i) => votes[i]).join("");
  const review = focus >= 0;
  const leadText = result
    ? count(selectedVotes, "A") + " : " + count(selectedVotes, "B")
    : chosen.length + " buyers";
  const needs = f.changed || !s.live.length || cash < f.care;
  const report = !!result || m.round % 4 !== 0;
  return (
    <div className="marketView">
      <div className="marketTop">
        <small>
          SEASON {season}　/　ROUND {(r % 4) + 1} OF 4
        </small>
        <b>{room ? "Guild vs guild" : "Solo · simulated rival"}</b>
        <strong>${cash} cash</strong>
      </div>
      <div className="town">
        <div className="skyline">
          {Array.from({ length: 27 }, (_, i) => (
            <i key={i} style={{ height: 16 + ((i * 23) % 53) + "%" }} />
          ))}
        </div>
        <div className="avenue" />
        <Shop />
        <Shop right />
        <div className="shopName">
          <b>{us}</b>
          {parts[mine.ids[0]].name} · ${mine.price}
        </div>
        <div className="shopName competitor">
          <b>{them}</b>
          {opponent
            ? parts[opponent.ids[0]].name + " · $" + opponent.price
            : room?.rivalReady
              ? "Price locked"
              : room?.rivalLive
                ? "Preparing"
                : "Pre-launch"}
        </div>
        <div className="crowdTitle">
          <b>{leadText}</b>
          <span>
            {review
              ? groups[focus]
              : result
                ? waiting + " unserved"
                : groups[r % 4] + " rush"}
          </span>
        </div>
        <div
          key={r + "-" + play + "-" + !!result + "-" + focus}
          className="crowd"
          aria-hidden="true"
        >
          {all.map((i) => {
            const v = votes[i],
              land = v === "A" ? -1 : v === "B" ? 1 : 0;
            const rank = v ? votes.slice(0, i).split(v).length - 1 : i;
            return (
              <i
                key={i}
                className={"ped " + (land ? "moveBuyer" : "")}
                style={
                  {
                    opacity: review && segment(i, r) !== focus ? 0.1 : 1,
                    left: 50 + ((i % 7) - 3) * 4.4 + "%",
                    top: 54 + Math.floor(i / 7) * 9 + "%",
                    "--x": 50 + land * (23 + (rank % 5) * 4.3) + "%",
                    "--y": 73 + Math.floor(rank / 5) * 6 + "%",
                    "--delay": i * 55 + "ms",
                    "--shirt":
                      v === "A"
                        ? "#6ae8ce"
                        : v === "B"
                          ? "#ffa084"
                          : ["#ffd68a", "#97cbff", "#c1a0f6", "#f395b2"][
                              segment(i, r)
                            ],
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
      </div>
      {result && (
        <div className="shareBar" aria-label="Share of all potential buyers">
          {[won, waiting, lost].map((n, i) => (
            <i
              key={i}
              style={{
                width: (100 * n) / total + "%",
                background: ["#7ae6ce", "#5f567a", "#ffa584"][i],
              }}
            />
          ))}
        </div>
      )}
      <div className="marketTop" aria-live="polite">
        <b>
          {result
            ? final
              ? winner
              : won === lost
                ? "Round tied"
                : won > lost
                  ? "You led this round"
                  : them + " led this round"
            : "Most customers over four rounds wins"}
        </b>
        <span>
          {result
            ? Math.round((100 * won) / total) +
              "% share · $" +
              won * mine.price +
              " sales − $" +
              mine.cost +
              " upkeep = $" +
              net +
              " net"
            : "Profit breaks a tie · " + seats(mine) + " available slots"}
        </span>
      </div>
      <div className="districts">
        {groups.map((name, j) => {
          const ids = all.filter((i) => segment(i, r) === j);
          const ours = ids.filter((i) => votes[i] === "A").length,
            theirs = ids.filter((i) => votes[i] === "B").length;
          const edge = opponent ? merits(mine)[j] - merits(opponent)[j] : 0;
          return (
            <button
              key={name}
              aria-pressed={focus === j}
              onClick={() => highlight(focus === j ? -1 : j)}
            >
              <b>{name}</b>
              <strong>
                {result ? ours + " vs " + theirs : ids.length + " buyers"}
              </strong>
              <small>
                {opponent
                  ? edge > 0
                    ? "Your edge"
                    : edge < 0
                      ? "Rival edge"
                      : "Even appeal"
                  : "Price sealed"}
              </small>
              <span>{tips[j]}</span>
            </button>
          );
        })}
      </div>
      <div className="focusLine">
        {review ? (
          <>
            <span>
              {groups[focus]} ·{" "}
              {result
                ? count(selectedVotes, "A") +
                  " chose you, " +
                  count(selectedVotes, "B") +
                  " chose " +
                  them +
                  " and " +
                  count(selectedVotes, "-") +
                  " went unserved."
                : chosen.length + " potential buyers. " + tips[focus]}
            </span>
            <button onClick={() => highlight(-1)}>Show everyone</button>
          </>
        ) : (
          "Select a buyer group to follow its customers."
        )}
      </div>
      {result ? (
        <>
          <p>
            {result.overflow
              ? result.overflow +
                (result.overflow === 1 ? " buyer" : " buyers") +
                " preferred you but found no capacity. Check the server upgrade."
              : result.turned
                ? "Your rival ran out of capacity. Some buyers tried your service next."
                : "Both services had space for their preferred buyers."}{" "}
            {net < 0
              ? "Sales fell short of upkeep. Review price and active components."
              : ""}
          </p>
          <div className="marketTop">
            <button onClick={() => replay(play + 1)}>↻ Replay crowd</button>
            <button
              className="gold"
              onClick={() => {
                prepare(m.round);
                price(1);
                highlight(-1);
              }}
            >
              {final ? "New season →" : "Prepare next round →"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="priceLine">
            <b>Monthly price</b>
            {offsets.map((delta, i) => (
              <button
                key={i}
                disabled={locked || !lead}
                aria-pressed={selected === i}
                onClick={() => price(i)}
              >
                ${f.price + delta}
              </button>
            ))}
            <span>
              Break even at {Math.ceil(mine.cost / mine.price)} clients
            </span>
          </div>
          <div className="marketTop">
            <span>
              {locked
                ? "Waiting for the other lead. No charges yet."
                : needs
                  ? "Deploy an affordable product in the workshop to compete."
                  : !lead
                    ? "Your lead sets the final price."
                    : room
                      ? "Both offers settle together. Each side pays one month of upkeep."
                      : "Running this round pays $" +
                        f.care +
                        " upkeep and collects sales."}
            </span>
            {lead && !needs && (
              <button
                className="gold"
                onClick={() =>
                  act(
                    locked
                      ? { kind: "withdraw" }
                      : { kind: "bid", tier: selected },
                  )
                }
              >
                {locked
                  ? "Withdraw offer"
                  : room
                    ? "Lock price · $" + mine.price
                    : "Run market round →"}
              </button>
            )}
            {needs && workshop && (
              <button className="gold" onClick={workshop}>
                Open workshop →
              </button>
            )}
          </div>
        </>
      )}
      <div className="marketTop seasonLine">
        <span>
          Season clients{" "}
          <b>
            {report ? m.won : 0} vs {report ? m.lost : 0}
          </b>{" "}
          · Operating profit{" "}
          <b>
            ${report ? m.net : 0} vs ${report ? m.rivalNet : 0}
          </b>
        </span>
        {workshop && !needs && <button onClick={workshop}>Workshop</button>}
        {!result && m.last && !locked && (
          <button
            onClick={() => {
              highlight(-1);
              prepare(-1);
            }}
          >
            Last result
          </button>
        )}
      </div>
      <details>
        <summary>How buyers choose</summary>
        <p>
          Each buyer has one software budget. They compare the price with the
          usual price for that product category. Booking apps start with a
          support advantage, wikis with more features and stores with
          reliability. Discovery and mobile access improve visibility.
          Individual preferences vary. If the first choice fills up, the buyer
          tries the other vendor. A round advances one product month. The season
          compares clients served, then sales minus upkeep. Construction comes
          out of cash separately.
        </p>
      </details>
    </div>
  );
}
