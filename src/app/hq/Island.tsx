import { construction, patrol, planting } from "./campusLife";
import { useRef, useState } from "react";
import type { BuildingInstance as Building } from "@/types";
import { campus, network, range } from "./layoutModel";
import { getBuildingSpec } from "@/registries/buildings";
const point = (x: number, y: number) => [
  520 + 70 * (x - y - 2),
  295 + 31 * (x + y - 6),
];
export function Block({
  w,
  h,
  top,
  l,
  r,
  y = 0,
}: {
  w: number;
  h: number;
  top: string;
  l: string;
  r: string;
  y?: number;
}) {
  const d = w * 0.443;
  return (
    <g transform={`translate(0 ${y})`}>
      <path d={`M0 0L-${w} -${d}v-${h}l${w} ${d}Z`} fill={l} />
      <path d={`M0 0L${w} -${d}v-${h}l-${w} ${d}Z`} fill={r} />
      <path d={`M0 -${h}l-${w} -${d} ${w} -${d} ${w} ${d}Z`} fill={top} />
    </g>
  );
}
const steel = { top: "#f9f0db", l: "#ccd9df", r: "#7186a0" };
export function Tower({ b }: { b: Building }) {
  const main = b.kind === "server",
    cache = b.kind === "cache",
    accent = main ? "#59e6fb" : cache ? "#99f075" : "#ffb95c",
    floors = (main ? 4 : 2) + b.level;
  return (
    <>
      <ellipse cy="7" rx="61" ry="22" fill="#23395340" />
      <Block w={64} h={12} y={21} top="#edf0dd" l="#a5bdc7" r="#658499" />
      <Block w={54} h={10} y={6} top="#41476a" l="#535570" r="#303350" />
      {!main &&
        !cache &&
        [-43, 43].map((x) => (
          <g key={x} transform={`translate(${x} -22)`}>
            <Block w={21} h={45} top="#ffc769" l="#ab5c43" r="#763c38" />
            <path d="M0-55v-21m-6 0h12" stroke="#345065" strokeWidth="4" />
            <circle cy="-78" r="5" fill="#ffe1ae" />
          </g>
        ))}
      {Array.from({ length: floors }, (_, i) => (
        <g key={i} transform={`translate(0 ${-i * 13})`}>
          <Block w={43} h={14} top="#638996" l="#304960" r="#222e4f" />
          <path
            d="M-40 -24l38 17m4 0l38-17"
            stroke={accent}
            strokeWidth="5"
            strokeDasharray={cache ? "23 3" : "7 3"}
          />
          <Block w={48} h={4} y={-10} {...steel} />
        </g>
      ))}
      <g transform={`translate(0 ${-floors * 13})`}>
        <Block w={49} h={6} {...steel} />
        <Block w={39} h={7} y={-11} top={accent} l="#467e88" r="#31485d" />
        {main ? (
          <>
            <Block w={24} h={16} y={-21} {...steel} />
            <path stroke="#314461" strokeWidth="4" d="M0-48v-33" />
            <circle className="beacon" cy="-81" r="5" fill="#ff6446" />
            <path d="M2-75h25l-6 7 6 6H2" fill="#ef613d" />
          </>
        ) : cache ? (
          <path d="M3-48l-18 13h12l-3 8 20-13H1Z" fill="#22554c" />
        ) : (
          <g stroke="#744524" fill="none" strokeWidth="4">
            <path d="M0-28v-8l-14-6m14 6 14-6" />
          </g>
        )}
      </g>
      {cache &&
        [-29, 29].map((x) => (
          <g key={x} transform={`translate(${x} -3)`}>
            <Block w={19} h={23} top="#b6ed81" l="#326267" r="#204558" />
            <ellipse cy="-32" rx="12" ry="6" fill="#4f9575" />
            <path d="M-7-33h15M0-36v8" stroke="#ecffdd" strokeWidth="3" />
          </g>
        ))}
      {b.upgradeEndsAt !== null && (
        <path
          className="beacon"
          d="M-52 -23L0 1l52-24"
          fill="none"
          stroke="#ffb429"
          strokeWidth="10"
          strokeDasharray="9 4"
        />
      )}
    </>
  );
}
export function Crew({ x, y, tint }: { x: number; y: number; tint: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="14" ry="5" fill="#1d3f5555" />
      <g className="crew">
        <path d="M-4 0v-12m8 12v-12" stroke="#333656" strokeWidth="6" />
        <rect x="-9" y="-23" width="18" height="15" rx="4" fill={tint} />
        <rect x="-10" y="-38" width="21" height="17" rx="5" fill="#ffbf8a" />
        <path d="M-11-27v-11h4v-4H9v6h5v4H-6v5Z" fill="#473042" />
        <path d="M0-30v4m6-4v4" stroke="#413440" strokeWidth="2" />
      </g>
    </g>
  );
}
export function Pine({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="19" ry="7" fill="#13495c40" />
      <path d="M0 0v-25" stroke="#885239" strokeWidth="7" />
      {[0, -12, -23].map((dy, i) => (
        <g key={dy} transform={`translate(0 ${dy}) scale(${1 - i * 0.16})`}>
          <path
            d="M0-42L-21-11 0-4 21-11Z"
            fill={["#176c63", "#158275", "#34b585"][i]}
          />
          <path d="M0-42L-21-11 0-4Z" fill="#adf18b" opacity=".45" />
        </g>
      ))}
    </g>
  );
}
export function Skyline() {
  return (
    <svg
      className="skyline"
      viewBox="0 0 1500 850"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sunrise" x2="0" y2="1">
          <stop stopColor="#635795" />
          <stop offset=".3" stopColor="#ef9890" />
          <stop offset=".49" stopColor="#ffe2a2" />
          <stop offset="1" stopColor="#534674" />
        </linearGradient>
        <pattern
          id="lights"
          width="19"
          height="26"
          patternUnits="userSpaceOnUse"
        >
          <path d="M3 3h7v10H3Z" fill="#ffcd88" opacity=".43" />
        </pattern>
      </defs>
      <path fill="url(#sunrise)" d="M0 0h1500v850H0z" />
      <circle cx="1110" cy="199" r="99" fill="#ffd282" opacity=".24" />
      <circle cx="1110" cy="199" r="77" fill="#fff2b0" />
      {Array.from({ length: 27 }, (_, i) => (
        <path
          key={i}
          d={`M${(i * 287) % 1500} ${((i * 89) % 270) + 30}h${30 + ((i * 53) % 186)}`}
          className="cloudBand"
          stroke="#fff2ce"
          opacity=".32"
          strokeWidth={(i % 6) + 3}
          strokeLinecap="round"
        />
      ))}
      <g className="airship">
        <ellipse rx="54" ry="19" fill="#ffe8ac" />
        <path d="M-51 0Q-14 22 54 0Q26 32-51 0" fill="#eb7464" />
        <path d="M-39 0L-62 -18V14Z" fill="#ab5261" />
        <rect x="-10" y="17" width="25" height="9" rx="3" fill="#684964" />
        <path d="M-4 21h12" stroke="#ffd887" strokeWidth="3" />
      </g>
      {[0, 1, 2].map((k) => (
        <g key={k}>
          {Array.from({ length: 25 }, (_, i) => (
            <g
              key={i}
              transform={`translate(${i * 67 - 50} ${240 + k * 162 + ((i * 149 + 83 * k) % 180)})`}
              fill={["#ad7892", "#654f7b", "#343457"][k]}
            >
              <path d="M0 650V0h10v-18h20v-35h3v35h24V0h28v650Z" />
              <rect x="7" width="65" height="570" fill="url(#lights)" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

function Worksite({ b, now }: { b: Building; now: number }) {
  const work = construction(b, now);
  if (!work) return null;
  const height = (b.kind === "server" ? 132 : 86) + 13 * b.level;
  const lift = height - 22;
  return (
    <g className="worksite" pointerEvents="none">
      <g transform="translate(-69 0)">
        <path
          d={`M-7 0v-${height}h14V0`}
          fill="#be6f32"
          stroke="#613a46"
          strokeWidth="3"
        />
        {Array.from({ length: Math.floor(height / 15) }, (_, i) => (
          <path
            key={i}
            d={`M-6 ${-15 * i}l12-15h-12l12 15`}
            fill="none"
            stroke="#ffcb50"
            strokeWidth="2"
          />
        ))}
        <g transform={`translate(0 ${-height})`}>
          <path
            d="M-24 -5L0 -29 102 -5"
            stroke="#624557"
            strokeWidth="3"
            fill="none"
          />
          <rect
            x="-29"
            y="-9"
            width="138"
            height="11"
            rx="2"
            fill="#ffba35"
            stroke="#713f32"
            strokeWidth="2"
          />
          <rect x="-28" y="0" width="19" height="14" fill="#424359" />
          <rect x="0" y="1" width="24" height="20" rx="3" fill="#ffba35" />
          <rect x="4" y="4" width="16" height="10" fill="#286787" />
          <circle className="beacon" cy="-28" r="4" fill="#ff5446" />
          <g className="hoist">
            <path
              d="M0 0V14L-13 25H13L0 14"
              fill="none"
              stroke="#453345"
              strokeWidth="2.5"
            />
            <rect
              x="-17"
              y="23"
              width="34"
              height="12"
              fill="#537696"
              stroke="#263552"
              strokeWidth="2"
            />
            <path d="M-10 24v10M10 24v10" stroke="#ffe18b" strokeWidth="4" />
          </g>
        </g>
      </g>
      <path
        d={`M-55 -9V-${lift} M53 -9V-${lift}`}
        stroke="#4a4357"
        strokeWidth="5"
      />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M-56 ${-15 - (i * lift) / 3}l56 24 55-24`}
          fill="none"
          stroke="#ffc556"
          strokeWidth="4"
        />
      ))}
      <g transform="translate(64 13)">
        <Crew x={0} y={0} tint="#ff822f" />
        <path
          d="M-15 -34h29l-4 -9h-18Z"
          fill="#ffdc4a"
          stroke="#905128"
          strokeWidth="2"
        />
        <path
          className="sparks"
          d="M-23 -26l-7-5m7 11h-9m14-9v-9"
          stroke="#fff3ac"
          strokeWidth="3"
        />
      </g>
      <g transform={`translate(0 ${-height - 58})`}>
        <rect
          x="-67"
          width="134"
          height="36"
          rx="11"
          fill="#342946"
          stroke="#ffcb54"
          strokeWidth="2"
        />
        <text
          y="18"
          fill="#fff4b0"
          textAnchor="middle"
          fontSize="15"
          fontWeight="900"
        >
          {work.stage} · {work.seconds}s
        </text>
        <rect x="-54" y="24" rx="3" width="108" height="5" fill="#595073" />
        <rect
          x="-54"
          y="24"
          rx="3"
          width={108 * work.progress}
          height="5"
          fill="#ffca46"
        />
      </g>
    </g>
  );
}
function Staff({ buildings }: { buildings: Building[] }) {
  const site = buildings.find((b) => b.upgradeEndsAt !== null);
  const server = buildings.find((b) => b.kind === "server")!;
  return (
    <g pointerEvents="none" aria-hidden="true">
      {buildings
        .filter((b) => b.kind !== "server")
        .map((b, i) => {
          const route = patrol(
            buildings,
            b,
            site && site !== b ? site : server,
          );
          if (!route.length) return null;
          const path = route.map((t) => point(t.x, t.y).join(" ")).join(" L");
          return (
            <g
              key={b.id}
              className={route.length > 1 ? "patrol" : "standing"}
              style={
                route.length > 1
                  ? {
                      offsetPath: 'path("M' + path + '")',
                      offsetRotate: "0deg",
                      animationDuration: route.length * 1.25 + "s",
                      animationDelay: i ? "-1.3s" : "0s",
                    }
                  : undefined
              }
              transform={
                route.length === 1 ? "translate(" + path + ")" : undefined
              }
            >
              <Crew x={0} y={0} tint={i ? "#588fff" : "#fa7152"} />
              <rect
                x="7"
                y="-16"
                width="13"
                height="11"
                rx="2"
                fill={site ? "#ffc854" : "#453d64"}
              />
              <path d="M10-12h7" stroke="white" strokeWidth="2" />
            </g>
          );
        })}
    </g>
  );
}

type Props = {
  now: number;
  buildings: Building[];
  selected: number | null;
  moving: boolean;
  zoom: number;
  choose: (id: number) => void;
  place: (id: number, x: number, y: number) => void;
  dismiss: () => void;
};
export function Island({
  now,
  buildings,
  selected,
  moving,
  zoom,
  choose,
  place,
  dismiss,
}: Props) {
  const [pan, shift] = useState([0, 0]),
    [hover, over] = useState<number | null>(null);
  const drag = useRef<{
    x: number;
    y: number;
    id?: number;
    active: boolean;
  } | null>(null);
  const tiles = campus(buildings);
  const net = network(buildings);
  const candidate = hover === null ? null : tiles[hover];
  const preview =
    candidate && selected
      ? network(
          buildings.map((b) =>
            b.id === selected ? { ...b, ...candidate } : b,
          ),
        )
      : net;
  function rating(x: number, y: number) {
    if (!selected || buildings.some((b) => b.x === x && b.y === y))
      return "#f1d99f";
    const n = network(
      buildings.map((b) => (b.id === selected ? { ...b, x, y } : b)),
    );
    return n.broken ? "#ef8a75" : n.efficiency === 100 ? "#5fe1a4" : "#f6c469";
  }
  function hit(x: number, y: number) {
    const t = document.elementFromPoint(x, y)?.closest("[data-tile]");
    return t ? Number(t.getAttribute("data-tile")) : null;
  }
  return (
    <div
      className="land"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        const target = (e.target as Element).closest("[data-b]");
        drag.current = {
          x: e.clientX,
          y: e.clientY,
          id: target ? Number(target.getAttribute("data-b")) : undefined,
          active: false,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !e.isPrimary) return;
        const dx = e.clientX - d.x,
          dy = e.clientY - d.y;
        if (!d.active && Math.hypot(dx, dy) < 6) return;
        if (!d.active && d.id) choose(d.id);
        d.active = true;
        if (d.id) over(hit(e.clientX, e.clientY));
        else {
          const box =
            e.currentTarget.firstElementChild!.getBoundingClientRect();
          const bound = (n: number, m: number) => Math.max(-m, Math.min(n, m));
          shift(([x, y]) => [
            bound(x + dx, box.width * 0.45),
            bound(y + dy, box.height * 0.45),
          ]);
        }
        d.x = e.clientX;
        d.y = e.clientY;
      }}
      onPointerCancel={() => {
        drag.current = null;
        over(null);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d || !e.isPrimary) return;
        drag.current = null;
        over(null);
        const tile = hit(e.clientX, e.clientY);
        if (d.id && !d.active && !moving) choose(d.id);
        else if (
          tile !== null &&
          (d.id || (moving && selected)) &&
          (!d.active || d.id)
        ) {
          const t = tiles[tile];
          place(d.id && d.active ? d.id : (selected ?? d.id!), t.x, t.y);
        } else if (!d.active) dismiss();
      }}
    >
      {candidate && (
        <span className="dropHint">
          {preview.broken
            ? "Too far · 6 tiles max"
            : preview.delay + " ms · " + preview.efficiency + "% throughput"}
        </span>
      )}
      <svg
        className="island"
        viewBox="0 0 1040 560"
        style={{
          transform: `translate(-50%,-50%) translate(${pan[0]}px,${pan[1]}px) scale(${zoom})`,
        }}
      >
        <g strokeLinejoin="round">
          <path
            d="M30 233L660 512 1010 357V1440L660 1600 30 1450Z"
            fill="#343851"
          />
          <path d="M30 233L660 512V1600L30 1321Z" fill="#505072" />
          {tiles.slice(0, 14).map((_, i) => (
            <g
              key={i}
              transform={
                i < 9
                  ? `translate(${30 + i * 70} ${233 + i * 31}) skewY(24)`
                  : `translate(${660 + (i - 9) * 70} ${512 - (i - 9) * 31}) skewY(-24)`
              }
            >
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((k) => (
                <rect
                  key={k}
                  x="10"
                  y={48 + k * 34}
                  width="49"
                  height="18"
                  fill={k % 3 === i % 4 ? "#ffc487" : "#252e52"}
                />
              ))}
            </g>
          ))}
          <path
            d="M30 233L660 512 1010 357"
            stroke="#bc7457"
            strokeWidth="38"
            fill="none"
          />
          <path
            d="M30 233L660 512 1010 357"
            stroke="#ffe0a2"
            strokeWidth="16"
            fill="none"
          />
          {tiles.map(({ x, y }, i) => (
            <g key={i} transform={`translate(${point(x, y).join(" ")})`}>
              {y >= 5 && (
                <path d="M-70 0L0 31 70 0V18L0 49 -70 18Z" fill="#306379" />
              )}
              <path
                data-tile={i}
                d="M0-31L70 0 0 31 -70 0Z"
                stroke={moving ? "#fef6ac" : "#93c676"}
                strokeWidth={moving ? 2 : 1}
                fill={
                  hover === i
                    ? preview.broken
                      ? "#fa716a"
                      : "#ffe781"
                    : moving
                      ? rating(x, y)
                      : y >= 5
                        ? "#75d7db"
                        : (x + y) % 2
                          ? "#93d37c"
                          : "#a1db82"
                }
              />
              {y >= 5 && (
                <g pointerEvents="none">
                  <ellipse rx="29" ry="14" fill="#306379" />
                  <path
                    d="M-18 0h36m-18-9v18m-12-15 24 12m0-12-24 12"
                    stroke="#92fbee"
                    strokeWidth="4"
                  />
                </g>
              )}
              {moving && <circle pointerEvents="none" r="5" fill="#fff2ad" />}
            </g>
          ))}
          <g pointerEvents="none">
            {[
              [145, 201],
              [174, 214],
              [341, 118],
              [375, 103],
              [418, 125],
              [766, 278],
              [920, 359],
              [885, 367],
              [687, 474],
            ].map(([x, y]) => (
              <Pine key={x} x={x} y={y} />
            ))}
            {!moving && (
              <>
                <path
                  d="M194 233l390 173 260-115M404 328l276-122"
                  fill="none"
                  stroke="#75b477"
                  strokeWidth="42"
                />
                <path
                  d="M194 233l390 173 260-115M404 328l276-122"
                  fill="none"
                  stroke="#edce91"
                  strokeWidth="32"
                />
                <path
                  d="M194 233l390 173 260-115M404 328l276-122"
                  fill="none"
                  stroke="#ffe2a6"
                  strokeWidth="27"
                  strokeDasharray="16 3"
                />
                {planting.map(([x, y], i) =>
                  buildings.some((b) => b.x === x && b.y === y) ? null : (
                    <g
                      key={i}
                      transform={`translate(${point(x, y).join(" ")})`}
                    >
                      {i === 1 ? (
                        <>
                          <Block
                            w={55}
                            h={8}
                            top="#60778b"
                            l="#42526b"
                            r="#345364"
                          />
                          <ellipse
                            cy="-32"
                            rx="33"
                            ry="14"
                            fill="none"
                            stroke="#fdf2aa"
                            strokeWidth="3"
                          />
                          <path
                            d="M-10-39v14m20-14v14m-20-7h20"
                            stroke="#ffdb73"
                            strokeWidth="4"
                          />
                          <g className="bot">
                            <path
                              stroke="#2d4759"
                              strokeWidth="6"
                              d="M-25-64h50"
                            />
                            <ellipse
                              cx="-25"
                              cy="-68"
                              rx="14"
                              ry="4"
                              fill="#b1f7ff"
                            />
                            <ellipse
                              cx="25"
                              cy="-68"
                              rx="14"
                              ry="4"
                              fill="#b1f7ff"
                            />
                            <rect
                              x="-15"
                              y="-70"
                              width="30"
                              height="21"
                              rx="8"
                              fill="#fffae6"
                            />
                            <rect
                              x="-11"
                              y="-64"
                              width="22"
                              height="8"
                              rx="4"
                              fill="#21465b"
                            />
                            <path
                              d="M-6-60h4m4 0h4"
                              stroke="#57ffff"
                              strokeWidth="4"
                            />
                          </g>
                        </>
                      ) : (
                        <>
                          <Block
                            w={32}
                            h={12}
                            top="#f8d582"
                            l="#b77658"
                            r="#975f4c"
                          />
                          <Pine x={0} y={-19} />
                        </>
                      )}
                    </g>
                  ),
                )}
              </>
            )}
            {net.links.map(({ from, to, length }) => {
              const p = point(from.x, from.y),
                q = point(to.x, to.y);
              const route = p.join(",") + " " + q.join(",");
              const color =
                length > range ? "#d82c42" : length > 3 ? "#d98b16" : "#04856e";
              return (
                <g key={from.id}>
                  <polyline
                    points={route}
                    stroke="#487970"
                    strokeWidth="19"
                    fill="none"
                  />
                  <polyline
                    points={route}
                    stroke="#fff3aa"
                    strokeWidth="11"
                    fill="none"
                  />
                  <polyline
                    className={length > range ? "" : "signal"}
                    points={route}
                    stroke={color}
                    strokeWidth="8"
                    strokeDasharray="1 23"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              );
            })}
          </g>
          {!moving && <Staff buildings={buildings} />}
          {[...buildings]
            .sort((a, b) => a.x + a.y - b.x - b.y)
            .map((b) => (
              <g
                key={b.id}
                data-b={b.id}
                data-tile={tiles.findIndex((t) => t.x === b.x && t.y === b.y)}
                transform={`translate(${point(b.x, b.y).join(" ")})`}
                className="tower"
              >
                {selected === b.id && (
                  <ellipse
                    rx="78"
                    ry="35"
                    stroke="#fffba1"
                    strokeWidth="7"
                    fill="#ffe56b66"
                  />
                )}
                <g className="finishedTower" key={b.level}>
                  <Tower b={b} />
                </g>
                <g transform="translate(0 32)">
                  <rect
                    x="-62"
                    y="-10"
                    width="124"
                    height="23"
                    rx="9"
                    fill={selected === b.id ? "#673f20" : "#17394b"}
                  />
                  <text
                    y="6"
                    fontSize="13"
                    fontWeight="800"
                    fill="#fff"
                    textAnchor="middle"
                  >
                    {b.kind === "loadBalancer"
                      ? "Balancer"
                      : getBuildingSpec(b.kind).name}{" "}
                    · {b.level}
                  </text>
                </g>
                <Worksite b={b} now={now} />
              </g>
            ))}
        </g>
      </svg>
    </div>
  );
}
