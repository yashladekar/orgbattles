import { useEffect, useState } from "react";
import type {
  BuildingInstance,
  SimulationState,
  UserCommand,
  PlaceableNodeKind,
} from "@/types";
import { Block, Tower, Crew, Pine } from "./Island";

const wide = [
  [115, 323],
  [370, 197],
  [625, 323],
  [880, 197],
  [1135, 323],
];
const tall = [
  [132, 120],
  [375, 247],
  [132, 374],
  [375, 501],
  [132, 628],
];
const names = ["Traffic", "Cache", "Balancer", "Server", "Users"];
const colors = ["#d1baff", "#aff889", "#ffce71", "#80edff", "#67f4cd"];
const modules = ["cache", "loadBalancer"] as const;

function Terminal({ users }: { users: boolean }) {
  return users ? (
    <>
      <Pine x={-55} y={3} />
      <Pine x={44} y={-9} />
      <Crew x={-23} y={3} tint="#ffab64" />
      <Crew x={5} y={-15} tint="#bda3ff" />
      <Crew x={25} y={14} tint="#42c7d1" />
    </>
  ) : (
    <>
      <Block w={43} h={16} y={14} top="#f2ebfc" l="#adadd5" r="#796aa3" />
      <path d="M-10 -17L0 -58 10 -17" fill="#595083" />
      <g transform="translate(0 -59) rotate(30)">
        <path d="M-42 0a42 34 0 0 0 84 0" fill="#bbb6ef" />
        <ellipse
          rx="42"
          ry="12"
          fill="#584c86"
          stroke="#faf6ff"
          strokeWidth="5"
        />
        <path d="M0 0v-24" stroke="#fff" strokeWidth="5" />
        <circle cy="-24" r="7" fill="#ffb06a" />
        <path
          d="M-14 -36q14 -14 28 0M-24 -46q24 -23 48 0"
          fill="none"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}

export function RouteRoom({
  s,
  hits,
  buildings,
  send,
}: {
  s: SimulationState;
  hits: number;
  buildings: BuildingInstance[];
  send: (c: UserCommand) => void;
}) {
  const [portrait, setPortrait] = useState(false);
  const [step, select] = useState(0);
  const [drag, grab] = useState<PlaceableNodeKind | null>(null);
  useEffect(() => {
    const query = window.matchMedia("(max-aspect-ratio: 9/10)");
    const update = () => setPortrait(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const points = portrait ? tall : wide;
  const active = (kind: PlaceableNodeKind) =>
    s.nodes.find((n) => n.kind === kind);
  function toggle(kind: PlaceableNodeKind) {
    const node = active(kind);
    send(
      node
        ? { type: "REMOVE_NODE", nodeId: node.id }
        : { type: "PLACE_NODE", kind },
    );
  }
  const queue = s.packets.filter((p) => p.status === "processing").length;
  const notes = [
    "Purple dots are new requests, gold are repeats and mint are replies.",
    active("cache")
      ? "Cache handles repeats before they need server time."
      : "Cache bypassed. Every repeat now needs the server.",
    active("loadBalancer")
      ? "The balancer spreads work so more requests can run at once."
      : "Balancer bypassed. Fewer requests can run at once.",
    s.server.onFire
      ? "Server overheated. Try shorter routes or better cooling next shift."
      : queue + " waiting. A full queue drops requests and costs trust.",
    "Served users raise your score. Ship features to boost the multiplier.",
  ];
  const line = points.map((p) => p.join(",")).join(" ");
  return (
    <section className="routes" aria-label="Live request path">
      <svg
        className="flowMap"
        viewBox={portrait ? "0 0 510 725" : "0 0 1250 435"}
        aria-label="Traffic moving through your guild"
      >
        {["#242040", "#695989", "#353055", drag ? "#fff" : "#9896d0"].map(
          (c, i) => (
            <polyline
              key={i}
              points={line}
              stroke={c}
              strokeWidth={[35, 27, 21, 3][i]}
              transform={i === 0 ? "translate(0 5)" : undefined}
              fill="none"
              strokeDasharray={i === 3 ? "8 9" : undefined}
            />
          ),
        )}
        {s.packets.map((p) => {
          const pos = s.pipe.serverPos;
          const t =
            p.progress < pos
              ? (p.progress / pos) * 3
              : 3 + (p.progress - pos) / (1 - pos);
          const i = Math.min(3, Math.floor(t));
          const [x, y] = points[i],
            [u, v] = points[i + 1];
          return (
            <circle
              key={p.id}
              cx={x + (u - x) * (t - i)}
              cy={y + (v - y) * (t - i)}
              r={6}
              stroke="#fff9e5"
              strokeWidth="1.6"
              fill={
                i === 3
                  ? "#35f3c3"
                  : p.kind === "repeat"
                    ? "#ffb62f"
                    : "#be87ff"
              }
            />
          );
        })}
        {points.map(([x, y], i) => {
          const kind =
            i === 1
              ? "cache"
              : i === 2
                ? "loadBalancer"
                : i === 3
                  ? "server"
                  : null;
          const b = buildings.find((b) => b.kind === kind);
          const online = !kind || kind === "server" || !!active(kind);
          const accent = !online
            ? "#ff9386"
            : i === 3 && s.server.heat >= 75
              ? "#ff805f"
              : colors[i];
          const title =
            i === 1 && online && hits > 0
              ? "Cache · " + hits + " hits"
              : i === 3 && s.server.onFire
                ? "Overheated"
                : i === 3 && s.server.heat >= 75
                  ? "Hot · " + Math.round(s.server.heat) + "%"
                  : i === 4
                    ? s.resources.usersServed.toLocaleString() + " served"
                    : names[i] +
                      (b ? (online ? "  ·  Lv " + b.level : "  ·  OFF") : "");
          return (
            <g
              key={i}
              transform={`translate(${x} ${y})`}
              className="station"
              onClick={() => select(i)}
            >
              <Block
                w={98}
                h={19}
                y={65}
                top="#8f9eb8"
                l="#454568"
                r="#292844"
              />
              <Block w={98} h={5} y={52} top="#c9dcea" l={accent} r={accent} />
              <Block
                w={98}
                h={10}
                y={48}
                top={i === 4 ? "#8bc695" : "#c8d8ea"}
                l="#8694bd"
                r="#626792"
              />
              {(step === i || (drag === kind && !!drag)) && (
                <path
                  d="M-99 -5L0 -49 99 -5 0 39Z"
                  stroke="#fff9b6"
                  fill="#fff5ae66"
                  strokeWidth="5"
                />
              )}
              {b ? (
                <g
                  opacity={online ? 1 : 0.35}
                  transform={`scale(${b.level > 3 ? 0.77 : 0.91})`}
                >
                  <Tower b={b} />
                </g>
              ) : (
                <Terminal users={i === 4} />
              )}
              <rect
                x="-89"
                y="55"
                width="178"
                height="41"
                rx="14"
                fill="#282444"
                stroke={step === i ? "#fff4ab" : "#4e486c"}
                strokeWidth="3"
              />
              <text
                y="83"
                fill={accent}
                fontSize="21"
                fontWeight="850"
                textAnchor="middle"
              >
                {title}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="trace">
        <button
          aria-label="Previous station"
          onClick={() => select((step + 4) % 5)}
        >
          ‹
        </button>
        <div>
          <strong style={{ color: colors[step] }}>
            {step + 1} / 5　{names[step]}
          </strong>
          <div>{notes[step]}</div>
        </div>
        <button
          aria-label="Next station"
          onClick={() => select((step + 1) % 5)}
        >
          ›
        </button>
      </div>
      <div className="switches">
        {modules.map((k, i) => (
          <button
            key={k}
            aria-pressed={!!active(k)}
            onPointerDown={(e) => {
              delete e.currentTarget.dataset.dropped;
              if (!active(k)) {
                e.currentTarget.setPointerCapture(e.pointerId);
                grab(k);
              }
            }}
            onPointerCancel={() => grab(null)}
            onPointerUp={(e) => {
              if (
                drag === k &&
                document
                  .elementFromPoint(e.clientX, e.clientY)
                  ?.closest(".flowMap")
              ) {
                e.currentTarget.dataset.dropped = "yes";
                toggle(k);
                select(i + 1);
              }
              grab(null);
            }}
            onClick={(e) => {
              if (e.currentTarget.dataset.dropped) {
                delete e.currentTarget.dataset.dropped;
                return;
              }
              toggle(k);
              select(i + 1);
            }}
          >
            <span>{names[i + 1]}</span>
            {active(k) ? "Bypass" : "Reconnect"}
          </button>
        ))}
      </div>
    </section>
  );
}
