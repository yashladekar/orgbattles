import type { MetaState } from "@/types";
import { Tower, Block } from "./Island";
import { perks, type playBattle } from "./battleModel";
type Frame = ReturnType<typeof playBattle>[number];
export function BattleStage({
  board,
  frame,
  mask,
  focus,
  inspect,
  still,
}: {
  board: MetaState;
  frame?: Frame;
  mask: number;
  focus: number;
  inspect: (i: number) => void;
  still: boolean;
}) {
  const heat = frame?.heat ?? 0;
  const down = frame?.phase === "defeat";
  const glow = down ? "#ff545f" : heat >= 70 ? "#ff953f" : "#5af0ce";
  const phases = perks.filter(
    (p, i) =>
      mask & (1 << i) && frame && frame.time >= p.start && frame.time < p.end,
  );
  return (
    <div className={"theatre" + (still ? " still" : "")}>
      <svg viewBox="0 0 630 255" aria-label="Defense layout">
        <defs>
          <pattern
            id="isoGrid"
            width="60"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 14L30 0L60 14 30 28Z"
              stroke="#e0d6ff"
              opacity=".13"
              fill="none"
            />
          </pattern>
          <linearGradient id="night" x2="0" y2="1">
            <stop stopColor="#242345" />
            <stop offset="1" stopColor={heat > 70 ? "#a44b58" : "#63558b"} />
          </linearGradient>
        </defs>
        <rect width="630" height="255" fill="url(#night)" />
        <rect width="630" height="255" fill="url(#isoGrid)" />
        <path
          d="M92 173L315 112 538 173"
          stroke="#15152f"
          strokeWidth="27"
          fill="none"
        />
        <path
          d="M92 173L315 112 538 173"
          stroke="#696692"
          strokeWidth="18"
          fill="none"
        />
        {frame &&
          !down &&
          [0, 1].map((i) => (
            <path
              key={i}
              d={i ? "M315 112L538 173" : "M92 173L315 112"}
              stroke={i ? glow : "#ffc580"}
              className="stream"
              strokeDasharray={phases.length ? "2 16" : "2 31"}
              strokeLinecap="round"
              strokeWidth="8"
              fill="none"
            />
          ))}
        {(["cache", "loadBalancer", "server"] as const).map((k, i) => {
          const b = board.buildings.find((b) => b.kind === k)!;
          const accent = i === 2 ? glow : i ? "#ffc57a" : "#acf081";
          return (
            <g
              key={k}
              transform={`translate(${92 + i * 223} ${i === 1 ? 112 : 173})`}
              onClick={() => inspect(i)}
              role="button"
              tabIndex={0}
              aria-label={"Inspect " + k}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inspect(i);
                }
              }}
              className="station"
            >
              <Block
                w={85}
                h={18}
                y={54}
                l="#41395d"
                r="#282441"
                top="#9292b5"
              />
              <path
                d="M-85-2L0 36 85-2 0-40Z"
                stroke={focus === i ? "#fff4a8" : accent}
                strokeWidth={focus === i ? 6 : 3}
                fill="#635f8d"
              />
              <g
                transform={`scale(${b.level >= 4 ? 0.73 : 0.83})`}
                opacity={down ? 0.48 : 1}
              >
                <Tower b={b} />
              </g>
              {i === 2 && heat >= 70 && (
                <g className="smoke">
                  {[0, 1, 2].map((j) => (
                    <circle
                      key={j}
                      cx={-30 + j * 24}
                      cy={-79 - j * 14}
                      r={9 + j * 3}
                      fill={down ? "#312a46" : "#ffba76"}
                      style={{ animationDelay: -j * 0.6 + "s" }}
                    />
                  ))}
                </g>
              )}
              <rect
                x="-84"
                y="41"
                width="168"
                height="36"
                rx="12"
                fill="#201f3b"
                stroke={accent}
                strokeWidth="2"
              />
              <text
                y="65"
                textAnchor="middle"
                fontSize="19"
                fill={accent}
                fontWeight="850"
              >
                {["Cache", "Balancer", "Server"][i]} ·{" "}
                {frame
                  ? [frame.hits, frame.served, heat + "%"][i]
                  : "Lv " + b.level}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
