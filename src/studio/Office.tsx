import { useState, useRef, useEffect } from "react";
import type { Plan } from "@/types/studio";

export const desks = [
  "Client",
  "Build",
  "Test lab",
  "Servers",
  "Team",
  "Delivery",
  "Portfolio",
];
const sites = [
  [238, 363],
  [432, 253],
  [686, 253],
  [871, 360],
  [362, 479],
  [728, 482],
  [550, 575],
];
const pigments = [
  "#f39262",
  "#8bdcc2",
  "#a8bdee",
  "#f8bb65",
  "#f8a6bc",
  "#a6e1b6",
  "#fdce74",
];

function Box({
  x = 0,
  y = 0,
  w = 30,
  h = 20,
  top = "#ffd594",
  left = "#c17b53",
  right = "#985151",
}: {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  top?: string;
  left?: string;
  right?: string;
}) {
  const side = w * 0.45;
  return (
    <g transform={`translate(${x},${y})`}>
      <path d={`M0 ${side}l${-w} ${-side}v${-h}l${w} ${side}Z`} fill={left} />
      <path d={`M0 ${side}l${w} ${-side}v${-h}l${-w} ${side}Z`} fill={right} />
      <path
        d={`M0 ${side - h}l${w} ${-side}l${-w} ${-side}l${-w} ${side}Z`}
        fill={top}
      />
    </g>
  );
}
function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="24" ry="10" fill="#502c4744" />
      <Box w={19} h={22} top="#895341" left="#fff4c6" right="#e49565" />
      {[-2, 1, 0, 2, -1].map((i) => (
        <path
          key={i}
          d="M0 -18q-19 -26 0 -61q18 26 0 61"
          fill={["#367463", "#449062", "#296158", "#538b4a", "#84b860"][i + 2]}
          transform={`rotate(${i * 26},0,-18)`}
        />
      ))}
    </g>
  );
}
function Worker({
  x,
  y,
  shirt,
  player = false,
}: {
  x: number;
  y: number;
  shirt: string;
  player?: boolean;
}) {
  return (
    <g
      className={player ? "walker" : ""}
      style={{ transform: `translate(${x}px,${y}px)` }}
    >
      <ellipse rx="20" ry="8" fill="#31263e44" />
      <g className="bob">
        <path d="M-7 0v-19H7V0" stroke="#352941" strokeWidth="11" />
        <path d="M-14 -1h12m4 0h12" stroke="#fff4d9" strokeWidth="4" />
        <rect x="-15" y="-37" width="30" height="22" rx="5" fill={shirt} />
        <path
          d="M-17 -31v11m34 -11v11"
          stroke="#ee9769"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <rect x="-15" y="-59" width="31" height="26" rx="6" fill="#ffc599" />
        <path d="M-18 -43v-16h6v-5h24v5h6v9H-3v5h-5v-6h-4v8" fill="#522e3a" />
        <path d="M0 -46v5m10-5v5" stroke="#352439" strokeWidth="4" />
        {player && (
          <>
            <path d="M-19-55v-9h6v-5h23v5h6v6h8v5H-1v-2" fill="#f3533d" />
            <path d="M-7-83H8L0-74Z" fill="#fffece" />
          </>
        )}
      </g>
    </g>
  );
}
function Desk({
  i,
  plan,
  completed,
  slots,
}: {
  slots: number;
  i: number;
  plan: Pick<Plan, "apps" | "cache" | "hire">;
  completed: number;
}) {
  const [x, y] = sites[i];
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx="84" ry="31" cy="9" fill="#612d4830" />
      {i === 3 ? (
        Array.from({ length: plan.apps }, (_, n) => (
          <g
            key={n}
            transform={`translate(${(n - (plan.apps - 1) / 2) * 41} ${n * 6 - 10})`}
          >
            <Box w={34} h={76} top="#88a6ba" left="#364164" right="#222a47" />
            {[0, 1, 2, 3].map((j) => (
              <g key={j} transform={`translate(-28 ${j * 16 - 65}) skewY(24)`}>
                <rect width="23" height="10" fill="#111c30" />
                <rect
                  className="blink"
                  x="3"
                  y="3"
                  width="5"
                  height="4"
                  fill={plan.cache ? "#ffee7c" : "#50f6c8"}
                />
              </g>
            ))}
          </g>
        ))
      ) : (
        <>
          <Box w={48} h={28} left="#a65746" right="#713e46" />
          <Box y={-28} w={74} h={8} />
          {i === 6 ? (
            <>
              {Array.from({ length: slots }, (_, j) => (
                <g
                  key={j}
                  transform={`translate(${(j - (slots - 1) / 2) * 27} ${-35 + Math.abs(j - 1) * 2})`}
                >
                  <Box w={13} h={9} top="#794346" />
                  <path
                    d="M-10 -39h20l-3 15-5 4v7h6v4H-8v-4h6v-7l-5-4Z"
                    fill={completed > j ? "#fff19c" : "#ad7966"}
                  />
                </g>
              ))}
            </>
          ) : (
            <>
              <rect x="-6" y="-65" width="12" height="30" fill="#383247" />
              <rect
                x="-36"
                y="-90"
                width="72"
                height="49"
                rx="5"
                fill="#2a263d"
              />
              <rect
                x="-31"
                y="-85"
                width="62"
                height="37"
                fill={i === 0 ? "#963f5f" : "#204258"}
              />
              {i === 0 ? (
                <path
                  d="M-18-78h36v23h-36zM-18-78L0-65l18-13"
                  fill="none"
                  stroke="#ffd497"
                  strokeWidth="3"
                />
              ) : (
                [0, 1, 2, 3].map((j) => (
                  <rect
                    key={j}
                    x="-24"
                    y={-79 + j * 7}
                    width={[48, 26, 41, 30][j]}
                    height="3"
                    fill={j % 2 ? pigments[i] : "#96ebec"}
                  />
                ))
              )}
              <path d="M-23 -33h46l8 9h-62z" fill="#5e4962" />
              <Box
                x={39}
                y={-20}
                w={9}
                h={14}
                top="#6e4a45"
                left={pigments[i]}
                right="#f77552"
              />
            </>
          )}
        </>
      )}
    </g>
  );
}
function approach(i: number) {
  const [x, y] = sites[i];
  return [x + (x > 550 ? -80 : 80), y + 19];
}
export function Office({
  plan,
  open,
  next,
  foundry = false,
  tier = 0,
  peers = [],
  labels = desks,
  initialDesk = -1,
  incident = false,
  completed,
}: {
  plan: Pick<Plan, "apps" | "cache" | "hire">;
  open: (i: number) => void;
  next: number;
  foundry?: boolean;
  tier?: number;
  peers?: { id: string; desk: number }[];
  labels?: string[];
  initialDesk?: number;
  incident?: boolean;
  completed: number;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [at, move] = useState(() =>
    initialDesk < 0 ? [550, 413] : approach(initialDesk),
  );
  const [focus, aim] = useState(-1);
  const [active, set] = useState(-1);
  useEffect(() => {
    function navigate(e: KeyboardEvent) {
      if (
        document.querySelector("dialog[open]") ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey
      )
        return;
      const dir: Record<string, number[]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
        a: [-1, 0],
        d: [1, 0],
        w: [0, -1],
        s: [0, 1],
      };
      if (e.key === "e" || Object.hasOwn(dir, e.key)) {
        if (timer.current) clearTimeout(timer.current);
        set(-1);
      }
      if (e.key === "e") {
        e.preventDefault();
        open(focus < 0 ? next : focus);
        return;
      }
      if (!Object.hasOwn(dir, e.key)) return;
      e.preventDefault();
      if (e.repeat) return;
      const [dx, dy] = dir[e.key];
      const origin = focus < 0 ? at : sites[focus];
      const choices = sites
        .map(([x, y], i) => {
          const u = x - origin[0],
            v = y - origin[1],
            forward = u * dx + v * dy;
          return {
            i,
            forward,
            weight: Math.hypot(u, v) + Math.abs(u * dy - v * dx),
          };
        })
        .filter((a) => a.forward > 10)
        .sort((a, b) => a.weight - b.weight);
      const i = choices[0]?.i;
      if (i !== undefined) {
        move(approach(i));
        aim(i);
      }
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [focus, open, next, at]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  function visit(i: number) {
    if (timer.current) clearTimeout(timer.current);
    aim(i);
    set(i);
    move(approach(i));
    timer.current = setTimeout(() => {
      set(-1);
      open(i);
    }, 420);
  }
  return (
    <div className="office">
      <svg
        viewBox="0 0 1100 670"
        aria-hidden="true"
        onClick={
          foundry
            ? (e) => {
                const box = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - box.left) * 1100) / box.width,
                  y = ((e.clientY - box.top) * 670) / box.height;
                if (Math.abs(x - 550) / 476 + Math.abs(y - 385) / 210 > 1)
                  return;
                if (timer.current) clearTimeout(timer.current);
                set(-1);
                aim(-1);
                move([x, y]);
              }
            : undefined
        }
      >
        <defs>
          <linearGradient id="sky" x2="0" y2="1">
            <stop stopColor="#594989" />
            <stop offset=".36" stopColor="#ff9685" />
            <stop offset=".56" stopColor="#ffcb80" />
          </linearGradient>
          <pattern
            id="city"
            width="21"
            height="26"
            patternUnits="userSpaceOnUse"
          >
            <rect width="19" height="24" fill="#272743" />
            <rect
              width="7"
              height="12"
              x="6"
              y="7"
              fill="#eb9979"
              opacity=".53"
            />
          </pattern>
          <linearGradient id="glass" x2="0" y2="1">
            <stop stopColor="#83629e" />
            <stop offset=".65" stopColor="#ffaf82" />
            <stop offset="1" stopColor="#ffdc8c" />
          </linearGradient>
        </defs>
        <rect width="1100" height="670" fill="url(#sky)" />
        <circle cx="926" cy="114" r="58" fill="#ffdd98" />
        {Array.from({ length: 50 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 139) % 1100}
            cy={(i * 59) % 152}
            r={(i % 3) * 0.65}
            fill="#fff3ce"
          />
        ))}
        {[0, 1, 2].map((layer) => (
          <g key={layer}>
            {Array.from({ length: 22 }, (_, i) => (
              <g
                key={i}
                transform={`translate(${i * 56 - 35} ${87 + ((i * 71 + layer * 27) % 155) + layer * 118})`}
              >
                <rect
                  width="60"
                  height="600"
                  fill={["#89527d", "#473967", "#282640"][layer]}
                />
                <path
                  d="M6 0v-14h28v14m9 0v-33h3v33"
                  fill={["#89527d", "#473967", "#282640"][layer]}
                />
                <rect
                  x="7"
                  y="10"
                  width="47"
                  height="480"
                  fill="url(#city)"
                  opacity={layer * 0.34 + 0.12}
                />
              </g>
            ))}
          </g>
        ))}
        <Box
          x={550}
          y={414}
          w={518}
          h={38}
          top="#c57252"
          left="#874051"
          right="#552f4e"
        />
        <Box
          x={550}
          y={377}
          w={519}
          h={9}
          top="#f9ca8a"
          left="#ffc87a"
          right="#ea865c"
        />
        {[-1, 1].map((d) => (
          <g key={d} transform={`matrix(${d},.45,0,1,550,135)`}>
            <rect
              width="515"
              height="125"
              y="-125"
              fill={d === 1 ? "#88b7a3" : "#e4a275"}
            />
            <rect width="515" height="9" y="-125" fill="#ffe2a2" />
            {[0, 1, 2, 3, 4].map((n) => (
              <g key={n} transform={`translate(${17 + n * 99} -103)`}>
                <rect width="84" height="86" fill="#764152" />
                <rect x="5" y="5" width="74" height="76" fill="url(#glass)" />
                {[0, 1, 2, 3, 4].map((m) => (
                  <rect
                    key={m}
                    width="15"
                    height={11 + ((m * 13) % 29)}
                    x={5 + m * 15}
                    y={70 - ((m * 13) % 29)}
                    fill="#554476"
                  />
                ))}
                <path d="M41 4v77M5 25h75" stroke="#ffcc8b" strokeWidth="5" />
                <rect x="-5" y="84" width="94" height="6" fill="#ffe7a9" />
              </g>
            ))}
            <rect x="508" y="-125" width="10" height="126" fill="#853e46" />
          </g>
        ))}
        {Array.from({ length: 100 }, (_, n) => {
          const x = n % 10,
            y = Math.floor(n / 10),
            rug = x >= 3 && x <= 6 && y >= 3 && y <= 6;
          return (
            <Box
              key={n}
              x={550 + (x - y) * 51.5}
              y={159 + (x + y) * 23.175}
              w={51.5}
              h={1}
              top={
                rug
                  ? (n + y) % 2
                    ? "#60aba4"
                    : "#5aa59d"
                  : (n + y) % 2
                    ? "#edb879"
                    : "#f7c889"
              }
            />
          );
        })}
        <path
          d="M550 285l187 83-187 84-187-84Z"
          stroke="#ffe4b2"
          strokeWidth="4"
          fill="none"
        />
        {foundry && (
          <>
            <path
              d="M238 363L432 276L540 324L686 259L884 347L675 440L728 464"
              stroke="#fff5c9"
              strokeWidth="8"
              fill="none"
            />
            <path
              className="packets"
              d="M238 363L432 276L540 324L686 259L884 347L675 440L728 464"
              stroke={incident ? "#c03d32" : "#127965"}
              strokeWidth="6"
              strokeDasharray="1 20"
              strokeLinecap="round"
              fill="none"
            />
            <Worker x={286} y={455} shirt="#59baa6" />
            <Worker x={803} y={464} shirt="#ef7450" />
          </>
        )}
        <Plant x={550} y={179} />
        <Plant x={124} y={363} />
        <Plant x={964} y={355} />
        <Plant x={485} y={541} />
        <Plant x={627} y={536} />
        {desks.map((_, i) => (
          <Desk
            slots={foundry ? 4 : 3}
            key={i}
            i={i}
            plan={plan}
            completed={completed}
          />
        ))}
        {incident && (
          <g transform="translate(912 307)">
            <circle r="17" fill="#bd342d" />
            <path stroke="white" strokeWidth="5" d="M0 -10v12m0 3v5" />
          </g>
        )}
        {plan.hire !== "solo" && (
          <Worker
            x={plan.hire === "qa" ? 753 : 799}
            y={plan.hire === "qa" ? 269 : 384}
            shirt="#8a5bbe"
          />
        )}
        {tier >= 2 &&
          [1, -1].slice(0, tier - 1).map((side) => (
            <g key={side} transform={`translate(${550 + side * 354} 526)`}>
              <Box
                w={122}
                h={23}
                top="#ffcf92"
                left="#a96053"
                right="#623959"
              />
              <Box w={76} h={26} top="#68b8a5" left="#4d7369" right="#356260" />
              <Box w={46} h={48} top="#ffe7a5" left="#bf775b" right="#7b434a" />
              <Worker x={-46} y={-32} shirt="#b588ff" />
              <Worker x={46} y={-32} shirt="#62cfde" />
              <Plant x={0} y={-51} />
            </g>
          ))}
        {tier > 0 && (
          <g transform="translate(563 226)">
            <Box w={31} h={25} top="#ffd478" />
            <rect
              x="-38"
              y="-63"
              width="76"
              height="42"
              rx="6"
              fill="#2a324f"
            />
            <path
              d="M-31-32l12-8 10 4 12-16 13 12 15-13"
              stroke="#6ff4cf"
              strokeWidth="4"
              fill="none"
            />
          </g>
        )}
        {peers.map((peer, i) => {
          const [x, y] = sites[peer.desk] ?? [535, 346];
          return (
            <g
              key={peer.id}
              transform={`translate(${x + (x > 550 ? -50 : 50) + (i % 3) * 26} ${y + 40 + Math.floor(i / 3) * 32})`}
            >
              <Worker x={0} y={0} shirt="#55dbed" />
              <rect
                x="-25"
                y="-90"
                width="50"
                height="22"
                rx="6"
                fill="#183855"
              />
              <text textAnchor="middle" y="-74" fill="white" fontSize="17">
                {peer.id.slice(0, 3)}
              </text>
            </g>
          );
        })}
        <Worker x={at[0]} y={at[1]} player shirt="#ffd454" />
      </svg>
      {labels.map((label, i) => (
        <button
          key={label}
          style={{
            left: sites[i][0] / 11 + "%",
            top: (sites[i][1] - 113) / 6.7 + "%",
          }}
          aria-label={label}
          onClick={() => visit(i)}
          className={`desk ${i === focus ? "aim" : ""} ${i === next ? "target" : ""} ${i === active ? "walking" : ""}`}
        >
          {label}
          {i === focus && <span className="keyHint">E</span>}
        </button>
      ))}
    </div>
  );
}
