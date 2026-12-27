import type { Frame } from "@/types/studio";
function Person({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cy="4" rx="18" ry="7" fill="#100b2666" />
      <path d="M-7 0v-20H7V0" stroke="#31294f" strokeWidth="9" />
      <rect x="-15" y="-33" width="30" height="21" rx="4" fill={color} />
      <path d="M-11-30h22v-20h-22z" fill="#ffbc8c" />
      <path d="M-13-38v-16h24v5h5v6h-20v6z" fill="#482d47" />
      <path stroke="#40283b" strokeWidth="3" d="M0-40v4m8-4v4" />
    </g>
  );
}
export function Venue({ frame, level }: { frame: Frame; level: number }) {
  const conflict =
    frame.claims.length > 1 && frame.claims.every((x) => x.startsWith("A12"));
  return (
    <svg
      viewBox="0 0 480 252"
      aria-label="Festival ticket booth and buyers"
      role="img"
    >
      <defs>
        <linearGradient id="evening" x2="0" y2="1">
          <stop stopColor="#393967" />
          <stop offset=".6" stopColor="#e88181" />
          <stop offset="1" stopColor="#ffcb88" />
        </linearGradient>
        <pattern
          id="windows"
          width="14"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <rect width="12" height="17" fill="#372f57" />
          <rect width="5" height="6" x="4" y="4" fill="#e9a478" />
        </pattern>
      </defs>
      <rect width="480" height="252" fill="url(#evening)" />
      <circle cx="375" cy="65" r="37" fill="#ffda94" />
      {Array.from({ length: 15 }, (_, i) => (
        <rect
          key={i}
          x={i * 34}
          y={46 + ((i * 47) % 84)}
          width="33"
          height="210"
          fill={i % 3 ? "#51416b" : "url(#windows)"}
        />
      ))}
      <path d="M0 127L480 152V252H0" fill="#292743" />
      <path d="M-35 203L221 72L521 216L300 338Z" fill="#c99875" />
      <path d="M22 204L228 101L444 208L242 306Z" fill="#eec38e" />
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={`M${40 + i * 25} ${196 - i * 12.5}l206 103m${-i * 25} ${i * 12.5}l202 -101`}
          stroke="#7b504423"
          strokeWidth="2"
        />
      ))}
      <path d="M139 70l92 41v84l-92-43z" fill="#266f79" />
      <path d="M231 111l88-42v82l-88 44" fill="#134452" />
      <path d="M138 67l92-43 91 43-90 45z" fill="#84d6ba" />
      <path d="M151 96l67 31v36l-67-31z" fill="#19293f" />
      <path d="M146 133l74 34-13 7-74-34z" fill="#ffc167" />
      <path
        d="M134 72l96 43 94-44"
        fill="none"
        stroke="#ffc87c"
        strokeWidth="9"
      />
      <g transform="translate(247 124) skewY(-25)">
        <text fontSize="13" fontWeight="900" fill="#95e7ca">
          SEAT
        </text>
        <text
          y="29"
          fontSize="30"
          fontWeight="900"
          fill={conflict ? "#ff7f76" : "#fff5bc"}
        >
          A12
        </text>
      </g>
      <path
        d="M0 13Q240 85 480 14"
        fill="none"
        stroke="#281e3e"
        strokeWidth="3"
      />
      {Array.from({ length: 16 }, (_, i) => (
        <circle
          key={i}
          cx={i * 31 + 7}
          cy={16 + Math.sin((i / 15) * Math.PI) * 36}
          r="4"
          fill={i % 2 ? "#ffe6af" : "#ffd453"}
        />
      ))}
      <Person
        x={frame.event.startsWith("Asha") ? 157 : 103}
        y={frame.event.startsWith("Asha") ? 191 : 204}
        color="#f65b52"
      />
      <Person
        x={frame.event.startsWith("Dev") ? 192 : 251}
        y={frame.event.startsWith("Dev") ? 221 : 237}
        color="#5488ff"
      />
      {level > 0 && <Person x={351} y={198} color="#c995fa" />}
      {level > 1 && <Person x={400} y={218} color="#e88348" />}
      {frame.claims.map((claim, i) => (
        <g key={i} transform={`translate(${315 + i * 9} ${10 + i * 32})`}>
          <rect
            width="136"
            height="29"
            rx="5"
            fill={conflict ? "#ff8876" : "#92efc6"}
          />
          <text
            x="68"
            y="20"
            textAnchor="middle"
            fontWeight="700"
            fontSize="15"
            fill="#272039"
          >
            {claim}
          </text>
        </g>
      ))}
    </svg>
  );
}
