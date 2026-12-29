import { CustomerMarketView } from "./CustomerMarketView";
import { openingMarket, runMarketDay } from "./customers";
import {
  useMemo,
  useState,
  useEffect,
  useRef,
  type PointerEvent,
  type CSSProperties,
} from "react";
import { createRoot } from "react-dom/client";
import {
  catalog,
  simulate,
  cost,
  briefs,
  starterKinds,
  chain,
  link,
  insert,
  layout,
  remove,
  type Graph,
  type Kind,
  type Part,
} from "./engine";
import { portfolio, service } from "./service";
import { Office } from "../../src/studio/Office";
import { loadProgress, saveKey } from "./progress";
import {
  career,
  inspect,
  stages,
  upgrades,
  requirement,
  requests,
} from "./career";
import { Team, useTeam, hosted } from "./team";
import { Guide } from "../../src/studio/Guide";
import { GuildGame } from "../../src/app/hq/GuildGame";
import "./style.css";
import "./office.css";
const stations = [
  "Clients",
  "Build",
  "Test lab",
  "Servers",
  "Library",
  "Delivery",
  "Portfolio",
];
const items = Object.keys(catalog) as Kind[];
const paths = [
  "M3 12H21M15 6L21 12L15 18M3 6V18",
  "M12 12A4 4 0 1 0 12 4A4 4 0 0 0 12 12M4 21Q4 14 12 14T20 21",
  "M12 2L21 6V12Q20 19 12 22Q4 19 3 12V6ZM8 12L11 15L16 9",
  "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17",
  "M3 6A9 3 0 1 1 21 6A9 3 0 1 1 3 6V18A9 3 0 0 0 21 18V6M3 12Q12 18 21 12",
  "M5 3H19V21L15 18L12 21L9 18L5 21ZM9 8H15M9 12H14",
  "M3 6H21M3 18H21M4 9V15M9 9V15M14 9V15M19 9V15",
  "M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M19 9H22M2 15H5M19 15H22",
  "M12 4A9 9 0 1 1 11.9 4M12 8V13L16 15M10 1H14",
  "M4 17H20L18 13V10A6 6 0 0 0 6 10V13ZM10 20Q12 23 14 20",
  "M13 2L4 14H11L10 22L20 9H13Z",
  "M10 3A7 7 0 1 1 9.9 3M15 15L21 21",
  "M4 20V14H8V20ZM10 20V9H14V20ZM16 20V4H20V20Z",
  "M2 5H22V19H2ZM2 10H22M6 15H10",
  "M3 6H10L12 9H21V20H3ZM3 12H21",
  "M3 12L8 6L13 12L8 18ZM13 12H22M18 12V16M21 12V15",
  "M2 5H14M8 2V5M4 8Q6 14 12 16M12 5Q11 12 3 16M12 21L17 10L22 21M14 17H20",
  "M3 3V21H22M6 16L11 10L15 13L21 5M17 5H21V9",
  "M3 12H8L14 5H21M8 12L14 19H21M18 2L21 5L18 8M18 16L21 19L18 22",
  "M3 5H21V18H12L6 22V18H3ZM8 11L11 14L16 8",
];
const colors = [
  "#50e1c2",
  "#8ebfff",
  "#c5a0ff",
  "#ffbc70",
  "#8ebfff",
  "#ffbc70",
  "#6bdfdf",
  "#6bdfdf",
  "#ffbc70",
  "#f7ae8b",
  "#f8d475",
  "#90baff",
  "#c5a0ff",
  "#60deb7",
  "#90baff",
  "#c5a0ff",
  "#f7ae8b",
  "#6bdfdf",
  "#6bdfdf",
  "#50e1c2",
];
const tone = (k: Kind) => colors[items.indexOf(k)];
function Icon({ k }: { k: Kind }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[items.indexOf(k)]} />
    </svg>
  );
}
function Machine({ k }: { k: Kind }) {
  return (
    <svg className="machine" viewBox="0 0 100 74" aria-hidden="true">
      <path d="M4 50L50 28L96 50L50 73Z" fill="#050d19" />
      <path
        d="M7 39L50 60L93 39V48L50 69L7 48Z"
        fill="#182e47"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M7 39L50 18L93 39L50 60Z" fill="#273f58" />
      <path d="M17 21L50 37L83 21V42L50 58L17 42Z" fill="currentColor" />
      <path d="M17 21L50 37V58L17 42Z" fill="#09192e" opacity=".4" />
      <path d="M50 37L83 21V42L50 58Z" fill="#09192e" opacity=".76" />
      <path
        d="M17 21L50 5L83 21L50 37Z"
        fill="#152740"
        stroke="currentColor"
        strokeWidth="2"
      />
      <g transform="translate(35 21) scale(1.25 .64) translate(0 -12)">
        <Icon k={k} />
      </g>
      <path
        d="M23 31L42 40M23 36L42 45"
        stroke="#12213a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M58 45L62 43M67 41L71 39M75 37L78 35"
        stroke="currentColor"
        strokeWidth="3"
      />
    </svg>
  );
}
type Pack = { name: string; keys: Kind[] };
const storage = "org.demo.foundry.1";
function restore() {
  try {
    const list = JSON.parse(localStorage.getItem(storage) || "[]");
    if (Array.isArray(list))
      return list
        .filter(
          (p) =>
            p &&
            typeof p.name === "string" &&
            Array.isArray(p.keys) &&
            p.keys.length &&
            p.keys.length <= 20 &&
            p.keys.every((k: Kind) => items.includes(k)),
        )
        .slice(0, 12) as Pack[];
  } catch {}
  return [];
}
const buyers = [
  "#ffd284",
  "#fd9297",
  "#9acbff",
  "#c7a0ff",
  "#47e4bf",
  "#ffb977",
  "#e8a6dc",
  "#71d1ff",
];
type Drag = {
  boardPoint?: { x: number; y: number };
  x: number;
  y: number;
  startX: number;
  startY: number;
  moving: boolean;
  node?: number;
  wire?: number;
  keys?: Kind[];
};
function App() {
  const [initial] = useState(loadProgress);
  const [saving, canSave] = useState(initial.available);
  const drafts = useRef({ ...initial.progress.drafts });
  const loads = useRef({ ...initial.progress.rush });
  const undoByJob = useRef<Record<number, Graph[]>>({});
  const [trace, follow] = useState<number | null>(null);
  const [fit, adjust] = useState(true);
  const [job, choose] = useState(initial.progress.job),
    [g, set] = useState(
      () => initial.progress.drafts[job] ?? layout(starterKinds[job]),
    ),
    [history, remember] = useState<Graph[]>([]);
  const [rush, stress] = useState(initial.progress.rush[job] ?? false),
    [paused, pause] = useState(false),
    [tick, seek] = useState(0);
  const [picked, pick] = useState<Kind[]>([]),
    [selected, focus] = useState<number | null>(null),
    [source, start] = useState<number | null>(null);
  const [message, say] = useState(""),
    [drag, draw] = useState<Drag | null>(null),
    [from, pack] = useState<number | null>(null);
  const [library, save] = useState(restore),
    [tab, section] = useState(false),
    [query, search] = useState("");
  const [hint, help] = useState(false),
    [circuit, mark] = useState<[number, number] | null>(null);
  const board = useRef<HTMLDivElement>(null),
    pointer = useRef<Drag | null>(null),
    skip = useRef(false);
  const frames = useMemo(() => simulate(g, job, rush), [g, job, rush]);
  const t = Math.min(frames.length - 1, tick),
    frame = frames[t],
    end = frames[frames.length - 1],
    price = cost(g);
  const get = (id: number) => g.nodes.find((n) => n.id === id)!;
  const active = selected === null ? undefined : get(selected);
  useEffect(() => {
    if (paused || drag || frames.length === 1) return;
    const id = setTimeout(
      () => seek(t === frames.length - 1 ? 0 : t + 1),
      t === frames.length - 1 ? 3600 : 1000,
    );
    return () => clearTimeout(id);
  }, [frames, paused, t, drag]);
  function clear() {
    follow(null);
    pick([]);
    focus(null);
    start(null);
    pack(null);
    say("");
    mark(null);
  }
  function reset() {
    clear();
    seek(0);
    pause(false);
  }
  function change(next: Graph) {
    help(false);
    remember([...history.slice(-29), g]);
    set(next);
    reset();
  }
  function safe(fn: () => void) {
    try {
      fn();
    } catch (e) {
      say((e as Error).message);
    }
  }
  function apply(keys: Kind[], x: number, y: number, edge?: [number, number]) {
    safe(() => change(insert(g, keys, x, y, edge)));
  }
  function selectNode(id: number) {
    if (from !== null) {
      safe(() => {
        const keys = chain(g, from, id);
        const name = window
          .prompt(
            "Name this reusable component",
            keys.map((k) => catalog[k][0]).join(" + "),
          )
          ?.trim()
          .slice(0, 48);
        if (!name) return;
        const next = [
          { name, keys },
          ...library.filter((p) => p.name !== name),
        ].slice(0, 12);
        save(next);
        clear();
        section(true);
        say(name + " saved. Insert it on any wire.");
        try {
          localStorage.setItem(storage, JSON.stringify(next));
        } catch {
          say("Library is available until this tab closes.");
        }
      });
      return;
    }
    if (source !== null) {
      safe(() => change(link(g, source, id)));
      return;
    }
    clear();
    focus(id);
  }
  function midpoint(edge: [number, number]) {
    const a = get(edge[0]),
      b = get(edge[1]);
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  function coords(x: number, y: number) {
    const rect = board.current!.getBoundingClientRect();
    return {
      x: ((x - rect.left) * 900) / rect.width,
      y: ((y - rect.top) * 460) / rect.height,
    };
  }
  function bind(data: Partial<Drag>, tap: () => void) {
    return {
      onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
        if (e.button !== 0 || !e.isPrimary) return;
        skip.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
        pointer.current = {
          x: e.clientX,
          y: e.clientY,
          startX: e.clientX,
          startY: e.clientY,
          moving: false,
          ...data,
        };
      },
      onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
        const d = pointer.current;
        if (
          !d ||
          (!d.moving &&
            Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6)
        )
          return;
        pointer.current = {
          ...d,
          x: e.clientX,
          y: e.clientY,
          boardPoint: coords(e.clientX, e.clientY),
          moving: true,
        };
        draw(pointer.current);
      },
      onPointerCancel: () => {
        pointer.current = null;
        draw(null);
      },
      onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
        const d = pointer.current;
        pointer.current = null;
        draw(null);
        if (!d?.moving) return;
        skip.current = true;
        const { x, y } = coords(e.clientX, e.clientY);
        const target = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>("[data-id],[data-gap]")?.dataset;
        if (d.wire) {
          if (target?.id) safe(() => change(link(g, d.wire!, +target.id!)));
          else say("Drop the cable on a destination module.");
          return;
        }
        if (x < 0 || x > 900 || y < 0 || y > 460) return;
        if (d.keys)
          apply(d.keys, x, y, target?.gap ? g.edges[+target.gap] : undefined);
        if (d.node) {
          const pos = {
            x: Math.max(70, Math.min(830, x)),
            y: Math.max(63, Math.min(396, y)),
          };
          if (
            g.nodes.some(
              (n) =>
                n.id !== d.node &&
                Math.abs(n.x - pos.x) < 130 &&
                Math.abs(n.y - pos.y) < 99,
            )
          ) {
            say("That space is occupied.");
            return;
          }
          change({
            ...g,
            nodes: g.nodes.map((n) => (n.id === d.node ? { ...n, ...pos } : n)),
          });
        }
      },
      onClick: () => {
        if (!skip.current) tap();
        skip.current = false;
      },
    };
  }
  function tool(keys: Kind[]) {
    clear();
    pick(keys);
    say(
      (keys.length === 1
        ? catalog[keys[0]][3] + " $" + catalog[keys[0]][2] + "/mo. "
        : "") + "Tap a gold + to insert, or tap the grid to place.",
    );
  }
  const [wins, award] = useState(() =>
    briefs.map((_, i) => initial.progress.wins[i] ?? 0),
  );
  const [rounds, advance] = useState(() =>
    briefs.map((_, i) => initial.progress.stages[i] ?? 0),
  );
  const [skills, learn] = useState(initial.progress.skills);
  const stage = rounds[job];
  const profile = career(wins, skills);
  const review = useMemo(
    () => inspect(g, job, stage, rush),
    [g, job, stage, rush],
  );
  const pass = review.ok;
  const summary =
    stage === 0
      ? briefs[job][1]
      : requests[job] + (stage > 1 ? " " + requirement(job, stage) : "");
  const waveOK = end.passed === end.customers.length;
  const maintenance = (
    <span>
      Upkeep ${price.care} + support ${review.debt}/mo · {review.loose} unused ·{" "}
      {review.missed} failed at peak · {review.late} timed out
    </span>
  );
  const failure = end.customers.find((c) => c.ok === false);
  const outcomes = end.customers.map((c) => c.result);
  const cause =
    [
      "Add a gateway",
      "Open output",
      "Double booking",
      "Overloaded",
      "Retry needs receipt",
      "Sent before translation",
    ].find((m) => outcomes.includes(m)) ?? failure?.result;
  const offline = g.nodes.some((n) => n.off);
  const suggested: [Kind, Kind] | undefined =
    cause === "Overloaded"
      ? ["queue", job === 1 || job === 3 ? "gate" : "api"]
      : cause === "Retry needs receipt"
        ? ["receipt", "auth"]
        : cause === "Timed out"
          ? ["worker", "queue"]
          : cause === "Double booking"
            ? ["lock", "auth"]
            : cause === "Sent before translation"
              ? ["translate", "gate"]
              : cause === "Missing rank or cache"
                ? ["cache", "api"]
                : cause === "Unsafe delivery" && job === 3
                  ? ["encrypt", "gate"]
                  : undefined;
  const target =
    suggested &&
    !offline &&
    !g.nodes.some((n) => n.k === suggested[0]) &&
    g.edges.some(([id]) => get(id).k === suggested[1])
      ? suggested
      : undefined;
  const tip =
    waveOK && !pass
      ? stage >= 2 && !rush
        ? "Tap Normal ×4 to test eight requests."
        : review.blocker === requests[job]
          ? [
              "Add Checkout between Seat lock and Database.",
              "Insert Database after Encryption and before Notify.",
              "Insert Analytics right after Gateway.",
              "Insert Database after File store.",
            ][job]
          : stage === 3 && (job === 1 || job === 3)
            ? "Queue only verified members. Put Queue after Permission to avoid needing a Worker."
            : stage === 3 && job === 0
              ? "Remove optional notifications. Keep Checkout and retry handling."
              : review.blocker
      : target
        ? `Find ${catalog[target[0]][0]} in Parts, then tap the highlighted + after ${catalog[target[1]][0]}.`
        : cause === "Timed out"
          ? "Reduce delays. A Worker after Queue can finish a slow request in the background."
          : cause === "Overloaded"
            ? "A service can handle two requests per tick. Put Queue before the bottleneck."
            : cause === "Retry needs receipt"
              ? "Asha retries a lost confirmation. Put Receipt between Identity and Seat lock."
              : cause === "Open output"
                ? "Tap the round output on the unfinished step, then tap the destination."
                : cause === "Add a gateway"
                  ? "Place a Gateway on the grid first, or choose Starter to restore the initial workflow."
                  : briefs[job][2];
  const guide =
    message ||
    (from !== null
      ? "Select the last component to package, or the same one to save it alone."
      : source !== null
        ? "Choose an input to complete this connection."
        : active
          ? catalog[active.k][3]
          : picked.length
            ? catalog[picked[0]][3]
            : pass
              ? "Wave complete. Correctly rejected requests count as passes."
              : !g.nodes.length
                ? "Start with Gateway. Tap a part, then tap the grid."
                : "Tap a part, then a + to insert it. Dragging works too. Use Hint if you get stuck.");

  const [desk, visit] = useState(-1);
  const [last, stand] = useState(-1);
  const [markets, setMarkets] = useState(initial.progress.markets);
  const [shipped, deliver] = useState(initial.progress.shipped);
  useEffect(() => {
    if (!saving) return;
    try {
      localStorage.setItem(
        saveKey,
        JSON.stringify({
          job,
          wins,
          skills,
          stages: rounds,
          drafts: { ...drafts.current, [job]: g },
          shipped,
          markets,
          rush: { ...loads.current, [job]: rush },
        }),
      );
    } catch {
      queueMicrotask(() => canSave(false));
    }
  }, [job, g, shipped, markets, rush, saving, wins, skills, rounds]);
  const panel = useRef<HTMLDialogElement>(null);
  const working = desk === 1 || desk === 4;
  const released =
    wins[job] > stage &&
    pass &&
    JSON.stringify(shipped[job]) === JSON.stringify(g);
  const live = useMemo(() => portfolio(shipped), [shipped]);
  const forecast = useMemo(() => service(g, job), [g, job]);
  const current = live.reports[job];
  const incident = released && current?.issue;
  function investigate(id: number) {
    const issue = live.reports[id].issue;
    if (!issue) return;
    const draft = id === job ? g : drafts.current[id];
    if (id !== job) switchJob(id);
    stress(true);
    open(1);
    if (draft && JSON.stringify(draft) !== JSON.stringify(shipped[id])) {
      reset();
      say(
        "Rush test on your current draft. Ship a passing fix at Delivery to replace the live version.",
      );
      return;
    }
    set(shipped[id]);
    seek(issue.tick);
    pause(true);
    follow(issue.index);
    focus(issue.at);
    say(
      issue.name +
        " · " +
        issue.result +
        " at " +
        issue.station +
        ". Edit the route, then ship a passing Rush test at Delivery.",
    );
  }
  const next = offline ? 3 : !pass ? 1 : released ? 0 : 5;
  function open(i: number) {
    clear();
    section(i === 4);
    search("");
    help(false);
    stand(i);
    visit(i);
    if (i === 2) {
      seek(0);
      pause(false);
    }
  }
  function switchJob(i: number) {
    drafts.current[job] = g;
    loads.current[job] = rush;
    undoByJob.current[job] = history;
    search("");
    section(false);
    choose(i);
    set(drafts.current[i] ?? layout(starterKinds[i]));
    remember(undoByJob.current[i] ?? []);
    reset();
    help(false);
    stress(loads.current[i] ?? false);
  }
  useEffect(() => {
    if (desk >= 0 && !working) panel.current?.showModal();
    window.scrollTo(0, 0);
    function back(e: KeyboardEvent) {
      if (e.key === "Escape" && working) {
        pointer.current = null;
        draw(null);
        skip.current = false;
        visit(-1);
      }
    }
    window.addEventListener("keydown", back);
    return () => window.removeEventListener("keydown", back);
  }, [desk, working]);
  const verdict = (c: (typeof frame.customers)[number]) =>
    (c.done ? (c.ok ? "✓ Pass · " : "✕ Fail · ") : "") + c.result;
  const score = (
    <b>
      {end.passed}/{end.customers.length} passed
    </b>
  );
  const count = Object.keys(shipped).length;
  const team = useTeam(job, desk);
  const teamWins = team.room?.wins;
  const rank = teamWins ? career(teamWins, []).tier : profile.tier;
  const teamStage = Math.min(3, teamWins?.[job] ?? 0);
  const teamCheck = useMemo(
    () => (hosted ? inspect(g, job, teamStage, rush) : null),
    [g, job, teamStage, rush],
  );
  const teamBar = (
    <Team
      job={job}
      team={team}
      stations={stations}
      stage={teamStage}
      g={g}
      rush={rush}
      canShip={!!teamWins && teamWins[job] < 4 && !!teamCheck?.ok}
      blocker={teamCheck?.blocker ?? ""}
      load={(snap) => {
        change(snap.graph);
        stress(snap.rush);
        open(1);
      }}
    />
  );
  function take(i: number) {
    if (i !== job) switchJob(i);
    const nextStage = Math.min(3, wins[i]);
    advance(rounds.map((v, k) => (k === i ? nextStage : v)));
    if (nextStage >= 2) stress(true);
    visit(-1);
  }
  const ribbon = (
    <div className="career">
      <b>
        {hosted ? "Personal" : "Dev"} Lv. {profile.level} · {profile.xp} XP
      </b>
      <progress max={250} value={profile.xp % 250} />
      <span>
        {profile.contracts}/16 contracts · {skills.length} skills
      </span>
      <span>
        {teamWins ? "Team · " : ""}
        {upgrades[rank]}
      </span>
    </div>
  );
  if (!working)
    return (
      <main className={hosted ? "hq" : "hq floorGame"}>
        <div className="hud">
          <strong>
            <i>ϟ</i> OrgBattle
          </strong>
          <div>
            <small>Build</small>${price.build}
          </div>
          <div>
            <small>Upkeep</small>${review.monthly}/mo
          </div>
          <div>
            <small>{rush ? "Rush" : "Normal"} test</small>
            {score}
          </div>
          <Guide
            area="Office"
            lessons={[
              [
                "Start at Clients",
                "Tap the floor to walk or select a desk. Read the client goal and budget first. Your office projects are separate from HQ battles.",
                "Clients",
                () => open(0),
              ],
              [
                "Build the system",
                "Use Library to explore components. In Build, drag components onto the path to change what happens to each request.",
                "Build",
                () => open(1),
              ],
              [
                "Test before delivery",
                "Trace a customer in Test lab. Switch to rush traffic to check load. Inspect Servers if a component goes offline.",
                "Test lab",
                () => open(2),
              ],
              [
                "Ship your work",
                "Check cost and upkeep before Delivery. Portfolio shows how your release handles peak traffic. Open a market day to serve customers. Trace a failure, fix the route and ship again.",
                "Delivery",
                () => open(5),
              ],
            ]}
          />
          <button onClick={() => open(6)}>
            ★ {count} / {briefs.length}
          </button>
        </div>
        {ribbon}
        {teamBar}
        {!saving && (
          <p role="status">
            Local save unavailable. This session lasts until reload.
          </p>
        )}
        <div className="room">
          <Office
            plan={{
              apps: Math.min(
                3,
                1 +
                  Number(rank > 0) +
                  g.nodes.filter((n) => n.k === "worker" || n.k === "split")
                    .length,
              ),
              cache: g.nodes.some((n) => n.k === "cache" && !n.off),
              hire: "qa",
            }}
            foundry
            tier={rank}
            peers={team.room?.peers}
            labels={stations}
            next={next}
            open={open}
            completed={teamWins ? teamWins.filter((v) => v > 0).length : count}
            initialDesk={last}
            incident={offline}
          />
          {hosted ? (
            <a className="baseLink" target="_blank" rel="noopener" href="#hq">
              Personal HQ ↗
            </a>
          ) : (
            <button className="baseLink" onClick={() => go("hq")}>
              ← Guild HQ
            </button>
          )}
          <div className="floorTag">
            0{rank + 1}　/　{upgrades[rank]}
          </div>
          <div className="walkHelp">
            Tap the floor to walk · Select a desk or use WASD + E
          </div>
        </div>
        <div className="dispatch">
          <div>
            <small>
              {hosted ? "Personal · " : ""}
              {stages[stage]}　/　
              {offline
                ? "Outage"
                : released
                  ? incident
                    ? "On call · " + incident.station
                    : "Delivered"
                  : pass
                    ? "Ready to ship"
                    : "In development"}
            </small>
            <h1>{briefs[job][0]}</h1>
            <p>
              {offline
                ? "A component is offline. Check the server rack."
                : released
                  ? incident
                    ? incident.result +
                      " · " +
                      current.failed +
                      " failed at peak · $" +
                      current.lost +
                      " revenue at risk per wave"
                    : "Peak traffic passed · 100% satisfaction · $" +
                      current.revenue +
                      " per wave"
                  : pass
                    ? "All customers passed this wave. Review the release at Delivery."
                    : summary}
            </p>
          </div>
          <button
            className="go"
            onClick={() => (incident ? investigate(job) : open(next))}
          >
            {incident ? "Trace failure" : stations[next]} →
          </button>
        </div>
        {desk >= 0 && (
          <dialog
            key={desk}
            ref={panel}
            onCancel={() => visit(-1)}
            aria-label={stations[desk]}
          >
            <button
              className="close"
              onClick={() => visit(-1)}
              aria-label="Back to office"
            >
              ×
            </button>
            <small>Studio　/　{stations[desk]}</small>
            <h2>
              {desk === 0
                ? "Choose a project"
                : desk === 6
                  ? "Your releases"
                  : briefs[job][0]}
            </h2>
            {desk === 0 &&
              briefs.map(([name, goal], i) => (
                <button
                  className="row"
                  key={i}
                  onClick={() => {
                    take(i);
                  }}
                >
                  <b>
                    0{i + 1}　{name} {shipped[i] ? "★ " : ""}
                    {i === job ? "· Current" : ""}
                  </b>
                  <span>{goal}</span>
                  <small>
                    {wins[i] === 4 ? "All complete" : stages[wins[i]]} ·{" "}
                    {wins[i]}/4
                  </small>
                  <span>
                    {wins[i] < 4
                      ? requirement(i, wins[i])
                      : "Revisit the cost review."}
                  </span>
                </button>
              ))}
            {desk === 2 && (
              <>
                <p>
                  Tick {t + 1} / {frames.length} · Select a customer to inspect
                  their request on the board.
                </p>
                <progress value={t + 1} max={frames.length} />
                {frame.customers.map((c, i) => (
                  <button
                    key={i}
                    className="row pair"
                    onClick={() => {
                      open(1);
                      pause(true);
                      follow(i);
                      focus(c.at < 1 ? null : c.at);
                      say(c.name + " · " + verdict(c));
                    }}
                  >
                    <b>
                      {c.name} · {c.key}
                    </b>
                    <span>{verdict(c)} ↗</span>
                  </button>
                ))}
                <button className="go" onClick={() => pause(!paused)}>
                  {paused ? "Resume" : "Pause"}
                </button>
              </>
            )}
            {desk === 3 && (
              <>
                <p>
                  {score} · Switch traffic or take a component offline to test
                  the design.
                </p>
                <button
                  className="go"
                  onClick={() => {
                    stress(!rush);
                    reset();
                  }}
                >
                  {rush ? "Rush ×8 → Normal ×4" : "Normal ×4 → Rush ×8"}
                </button>
                {g.nodes.map((n) => (
                  <button
                    key={n.id}
                    className="row pair"
                    onClick={() =>
                      change({
                        ...g,
                        nodes: g.nodes.map((x) =>
                          x === n ? { ...x, off: !x.off } : x,
                        ),
                      })
                    }
                  >
                    <b>
                      {catalog[n.k][0]} #{n.id}
                    </b>
                    <span>{n.off ? "Offline · Repair" : "Online · Fail"}</span>
                  </button>
                ))}
              </>
            )}
            {desk === 5 && (
              <>
                <p>{summary}</p>
                <b>
                  {stages[stage]} · {pass ? "Approved" : review.blocker}
                </b>
                <div className="proof">
                  {score} · {rush ? "Rush" : "Normal"} wave
                  <br />${price.build} build · ${review.monthly}/month
                  <br />
                  {maintenance}
                  <br />
                  {end.skills.join(" · ")}
                  <hr />
                  Peak forecast · {forecast.satisfaction}% satisfaction · $
                  {forecast.revenue} revenue per wave
                  {forecast.issue && (
                    <div>
                      {forecast.issue.station} · {forecast.issue.result} · $
                      {forecast.lost} lost per wave
                    </div>
                  )}
                  {current && !released && (
                    <div>
                      Live now · {current.satisfaction}% satisfaction · $
                      {current.revenue} per wave
                    </div>
                  )}
                </div>
                {pass && !offline ? (
                  <button
                    className="go"
                    onClick={() => {
                      deliver({ ...shipped, [job]: g });
                      if (wins[job] === stage) {
                        award(wins.map((v, k) => (k === job ? v + 1 : v)));
                        learn([...new Set([...skills, ...review.skills])]);
                      }
                      open(6);
                    }}
                  >
                    {released
                      ? "See release"
                      : current?.issue && !forecast.issue
                        ? "Ship repair"
                        : "Ship to portfolio"}{" "}
                    →
                  </button>
                ) : (
                  <button
                    className="go"
                    onClick={() => open(offline ? 3 : waveOK ? 1 : 2)}
                  >
                    {offline
                      ? "Repair at Servers"
                      : waveOK
                        ? "Revise design"
                        : "Trace failed requests"}{" "}
                    →
                  </button>
                )}
              </>
            )}
            {desk === 6 && (
              <>
                {count > 0 && (
                  <div className="proof">
                    <div className="officeResults">
                      <b>
                        Peak forecast <strong>${live.revenue} / wave</strong>
                      </b>
                      <b>
                        Reputation <strong>{live.reputation}%</strong>
                      </b>
                    </div>
                    <details>
                      <summary>How scoring works</summary>
                      Each correct outcome earns $10, including a required
                      rejection. Satisfaction is the share of correct outcomes
                      at peak. Reputation is the share of clients with all eight
                      requests handled correctly.
                    </details>
                    {Object.entries(live.reports).map(([id, s]) => (
                      <div className="serviceReport" key={id}>
                        <b>
                          {briefs[+id][0]} · {s.issue ? "On call" : "Healthy"}
                        </b>
                        <progress
                          max={8}
                          value={s.passed}
                          aria-label={briefs[+id][0] + " correct outcomes"}
                        />
                        <span>
                          {s.passed}/8 correct · {s.satisfaction}% satisfaction
                          · ${s.revenue} per wave
                        </span>
                        {s.issue && (
                          <>
                            <span>
                              {s.issue.name} · {s.issue.result} at{" "}
                              {s.issue.station} · ${s.lost} lost per wave
                            </span>
                            <button
                              className="go"
                              onClick={() => investigate(+id)}
                            >
                              {+id !== job
                                ? "Investigate"
                                : JSON.stringify(g) ===
                                    JSON.stringify(shipped[+id])
                                  ? "Trace failure"
                                  : "Test current draft"}{" "}
                              →
                            </button>
                          </>
                        )}
                        <CustomerMarketView
                          market={markets[+id] ?? openingMarket}
                          run={() =>
                            setMarkets((previous) => ({
                              ...previous,
                              [+id]: runMarketDay(
                                shipped[+id],
                                +id,
                                previous[+id] ?? openingMarket,
                              ),
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
                {team.room && (
                  <div className="proof">
                    Team · {team.room.wins.reduce((a, b) => a + b, 0)}/16
                    contracts
                    <br />
                    Your room skills ·{" "}
                    {team.room.skills.join(" · ") ||
                      "Share a design for release or ship one."}
                  </div>
                )}
                <p>
                  {profile.xp} XP · {profile.contracts}{" "}
                  {profile.contracts === 1 ? "contract" : "contracts"} · 100 XP
                  per new contract and 20 per new skill.{" "}
                  {count
                    ? "Inspect a shipped design. Your draft stays at Build."
                    : "Pass a test wave and visit Delivery to earn your first trophy."}{" "}
                  {saving
                    ? "Saved in this browser."
                    : "Storage unavailable. Keep this tab open."}
                </p>
                <div className="proof">
                  {skills.join(" · ") ||
                    "Ship your first design to demonstrate a skill."}
                  <br />
                  Office upgrades at 1, 3 and 6 contracts.{" "}
                  {teamWins ? "Room upgrades use team releases." : ""}
                </div>
                {wins[job] > stage && wins[job] < 4 && (
                  <button className="go" onClick={() => take(job)}>
                    Next · {stages[wins[job]]} →
                  </button>
                )}
                {Object.entries(shipped).map(([id, copy]) => (
                  <div className="proof" key={id}>
                    <b>
                      ★ {briefs[+id][0]} · {wins[+id]}/4 · ${cost(copy).build}
                    </b>
                    <svg
                      viewBox="0 0 900 460"
                      role="img"
                      aria-label="Released workflow"
                    >
                      {copy.edges.map(([a, b]) => {
                        const from = copy.nodes.find((n) => n.id === a)!,
                          to = copy.nodes.find((n) => n.id === b)!;
                        return (
                          <line
                            key={a + "-" + b}
                            x1={from.x}
                            y1={from.y}
                            x2={to.x}
                            y2={to.y}
                            stroke="#bc8742"
                            strokeWidth="6"
                          />
                        );
                      })}
                      {copy.nodes.map((n) => (
                        <g key={n.id} transform={`translate(${n.x} ${n.y})`}>
                          <rect
                            x="-75"
                            y="-26"
                            width="150"
                            height="52"
                            rx="12"
                            fill="#116653"
                          />
                          <text
                            textAnchor="middle"
                            y="8"
                            fontSize="25"
                            fill="#fffbea"
                          >
                            {catalog[n.k][0]}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                ))}
                <button className="go" onClick={() => open(count ? 0 : 1)}>
                  {profile.contracts === 16
                    ? "All shipped · Revisit projects"
                    : count
                      ? "Client projects"
                      : "Build"}{" "}
                  →
                </button>
              </>
            )}
          </dialog>
        )}
      </main>
    );
  const ghost = drag?.boardPoint;
  const point = (n: Part) => (drag?.node === n.id && ghost ? ghost : n);
  return (
    <main className="bench">
      <header>
        <div className="brand">
          <button className="home" onClick={() => visit(-1)}>
            ← Office
          </button>
          <span>Foundry</span>
        </div>
        <div className="numbers">
          <div>
            <small>Build cost</small>
            <b>${price.build}</b>
          </div>
          <div>
            <small>Upkeep</small>
            <b>${review.monthly} / mo</b>
          </div>
          <div>
            <small>Wave result</small>
            <b className={waveOK ? "mint" : "amber"}>
              {end.passed}/{end.customers.length} passed
            </b>
          </div>
        </div>
      </header>
      {teamBar}
      <div className="brief">
        <div>
          <small>
            {hosted ? "Personal · " : ""}
            {stages[stage]}　 /　 0{job + 1}
          </small>
          <h1>{briefs[job][0]}</h1>
          <p>{hint ? tip : summary}</p>
        </div>
        <div className="actions">
          <button
            onClick={() => {
              help(!hint);
              if (!hint && target) {
                section(false);
                search("");
                clear();
                requestAnimationFrame(() =>
                  document
                    .querySelector(".part.suggested")
                    ?.scrollIntoView({ block: "nearest", inline: "center" }),
                );
              }
            }}
          >
            {hint ? "Brief" : "Hint"}
          </button>
          <select
            aria-label="Scenario"
            value={job}
            onChange={(e) => switchJob(+e.target.value)}
          >
            {briefs.map((b, i) => (
              <option key={i} value={i}>
                {b[0]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="coach">
        <span role="status">
          {offline
            ? "A component is offline. Repair it before delivery."
            : current?.issue &&
                rush &&
                trace === current.issue.index &&
                paused &&
                JSON.stringify(g) === JSON.stringify(shipped[job])
              ? current.issue.name +
                " · " +
                current.issue.result +
                " at " +
                current.issue.station +
                ". Fix the route, pass Rush and ship again."
              : released
                ? "Already shipped · Choose your next project."
                : pass
                  ? "All checks passed · Ready for delivery."
                  : waveOK
                    ? review.blocker
                    : cause === "Double booking"
                      ? "A12 was written twice. Reserve the seat before saving it."
                      : cause === "Sent before translation"
                        ? "Members received the wrong language. Translate before Notify."
                        : cause === "Missing rank or cache"
                          ? "Repeat searches are doing the same work twice."
                          : cause === "Unsafe delivery"
                            ? "Check who can access the data and when it is protected."
                            : cause}
        </span>
        <button
          onClick={() => open(offline ? 3 : pass ? (released ? 0 : 5) : 2)}
        >
          {offline
            ? "Servers"
            : pass
              ? released
                ? "Clients"
                : "Delivery"
              : "Test lab"}{" "}
          →
        </button>
      </div>
      <details className="debt">
        <summary>{maintenance}</summary>
        Monthly support adds $5 per component outside a complete route, $3 per
        failed peak request and $2 extra per timeout. Remove unused parts and
        test under Rush to lower the estimate.
      </details>
      <div className="workspace">
        <aside>
          <div className="tabs">
            <button aria-pressed={!tab} onClick={() => section(false)}>
              Parts · 20
            </button>
            <button aria-pressed={tab} onClick={() => section(true)}>
              Library · {library.length}
            </button>
          </div>
          {!tab && (
            <input
              placeholder="Search components"
              aria-label="Search components"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          <div className="shelf">
            {!tab &&
              !items.some((k) =>
                catalog[k][0]
                  .toLowerCase()
                  .includes(query.trim().toLowerCase()),
              ) && (
                <button onClick={() => search("")}>
                  No matches · Show all parts
                </button>
              )}
            {!tab ? (
              items
                .filter((k) =>
                  catalog[k][0]
                    .toLowerCase()
                    .includes(query.trim().toLowerCase()),
                )
                .map((k) => (
                  <button
                    className={
                      hint && target?.[0] === k ? "part suggested" : "part"
                    }
                    key={k}
                    title={catalog[k][3] + " $" + catalog[k][2] + "/mo"}
                    aria-pressed={picked.length === 1 && picked[0] === k}
                    {...bind({ keys: [k] }, () => tool([k]))}
                  >
                    <i style={{ color: tone(k) }}>
                      <Icon k={k} />
                    </i>
                    <span>{catalog[k][0]}</span>
                    <em>${catalog[k][1]}</em>
                  </button>
                ))
            ) : library.length ? (
              library.map((p) => (
                <button
                  className="kit"
                  key={p.name}
                  {...bind({ keys: p.keys }, () => tool(p.keys))}
                >
                  {p.name}
                  <small>
                    {p.keys.length} parts · $
                    {p.keys.reduce((n, k) => n + catalog[k][1], 0)}
                  </small>
                </button>
              ))
            ) : (
              <p>
                Select a connected component on the board, choose Package, then
                tap its last step. Your reusable designs appear here.
              </p>
            )}
          </div>
          <footer>
            {tab ? "Keeps the last 12 designs" : "Hover for rules and upkeep"}
          </footer>
        </aside>
        <article>
          <div className="bar">
            <small className={paused ? "amber" : ""}>
              ● {paused ? "PAUSED" : "SIMULATING"}
            </small>
            <button
              aria-pressed={rush}
              onClick={() => {
                stress(!rush);
                reset();
              }}
            >
              {rush ? "Rush ×8" : "Normal ×4"}
            </button>
            <div className="spacer" />
            <button className="fitControl" onClick={() => adjust(!fit)}>
              {fit ? "Zoom" : "Fit"}
            </button>
            <button
              disabled={!history.length}
              onClick={() => {
                set(history.at(-1)!);
                remember(history.slice(0, -1));
                reset();
              }}
            >
              ↶ Undo
            </button>
            <button onClick={() => change(layout(starterKinds[job]))}>
              Starter
            </button>
            <button onClick={() => change({ nodes: [], edges: [] })}>
              Blank
            </button>
          </div>
          <div className="scroll">
            <div
              className={"board " + (fit ? "fit" : "")}
              ref={board}
              onClick={(e) => {
                if (e.currentTarget !== e.target) return;
                if (picked.length) {
                  const p = coords(e.clientX, e.clientY);
                  apply(picked, p.x, p.y);
                } else clear();
              }}
            >
              <svg className="wires" viewBox="0 0 900 460" aria-hidden="true">
                <defs>
                  <marker
                    id="arrow"
                    markerWidth="6"
                    markerHeight="6"
                    refX="4"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0 0L6 3L0 6Z" fill="#6be1c4" />
                  </marker>
                </defs>
                {g.edges.map(([a, b], i) => {
                  const u = point(get(a)),
                    v = point(get(b)),
                    angle = Math.atan2(v.y - u.y, v.x - u.x);
                  const path =
                    "M" +
                    u.x +
                    " " +
                    u.y +
                    "L" +
                    (v.x - Math.cos(angle) * 70) +
                    " " +
                    (v.y - Math.sin(angle) * 70);
                  return (
                    <g key={i}>
                      <path d={path} stroke="#08121f" strokeWidth="11" />
                      <path
                        d={path}
                        stroke={
                          get(a).off || get(b).off ? "#fc7c78" : "#54baac"
                        }
                        strokeWidth="3"
                        strokeDasharray="7 5"
                        markerEnd="url(#arrow)"
                      />
                    </g>
                  );
                })}
                {drag?.wire && ghost && (
                  <line
                    x1={get(drag.wire).x}
                    y1={get(drag.wire).y}
                    x2={ghost.x}
                    y2={ghost.y}
                    stroke="#ffce71"
                    strokeWidth="3"
                  />
                )}
                {frame.events.map((e) => {
                  if (
                    (trace !== null && trace !== e.id) ||
                    e.from < 0 ||
                    e.at === e.from ||
                    !get(e.at)
                  )
                    return null;
                  const a = get(e.from),
                    b = get(e.at);
                  return (
                    <circle
                      key={t + "-" + e.id}
                      fill={buyers[e.id]}
                      stroke="#061220"
                      strokeWidth="2"
                      r="8"
                    >
                      <animateMotion
                        dur=".8s"
                        begin="indefinite"
                        ref={(el) => {
                          if (
                            el &&
                            typeof (el as unknown as SVGAnimationElement)
                              .beginElement === "function"
                          )
                            (
                              el as unknown as SVGAnimationElement
                            ).beginElement();
                        }}
                        fill="freeze"
                        path={
                          "M" +
                          a.x +
                          " " +
                          (a.y + e.id * 5) +
                          "L" +
                          b.x +
                          " " +
                          (b.y + e.id * 5)
                        }
                      />
                    </circle>
                  );
                })}
              </svg>
              {g.edges.map((e, i) => {
                const { x, y } = midpoint(e);
                return (
                  <button
                    key={i}
                    data-gap={i}
                    aria-label={"Insert after " + catalog[get(e[0]).k][0]}
                    className={
                      "gap " +
                      (picked.length || drag?.keys ? "gold" : "") +
                      (hint && target?.[1] === get(e[0]).k ? " suggested" : "")
                    }
                    style={{ left: x / 9 + "%", top: y / 4.6 + "%" }}
                    onClick={() => {
                      if (picked.length) apply(picked, x, y, e);
                      else {
                        clear();
                        mark(e);
                        say(
                          "Choose a part, then tap this + again, or disconnect the wire.",
                        );
                      }
                    }}
                  >
                    +
                  </button>
                );
              })}
              {!g.nodes.length && (
                <div className="empty">
                  Place a Gateway to start your own flow
                </div>
              )}
              {g.nodes.map((n) => {
                const p = point(n),
                  lit = frame.events.some((e) => e.at === n.id),
                  bad =
                    n.off || frame.events.some((e) => e.at === n.id && e.bad);
                return (
                  <div
                    key={n.id}
                    className={
                      "station " +
                      (lit ? "lit " : "") +
                      (bad ? "bad " : "") +
                      (selected === n.id || from === n.id || source === n.id
                        ? "chosen"
                        : "")
                    }
                    data-id={n.id}
                    style={
                      {
                        left: p.x / 9 + "%",
                        top: p.y / 4.6 + "%",
                        "--accent": tone(n.k),
                      } as CSSProperties
                    }
                  >
                    <button
                      data-id={n.id}
                      className="node"
                      aria-label={catalog[n.k][0] + " node"}
                      {...bind({ node: n.id }, () => selectNode(n.id))}
                    >
                      <Machine k={n.k} />
                      <strong>{catalog[n.k][0]}</strong>
                    </button>
                    {n.k !== "reply" && (
                      <button
                        className="port"
                        data-id={n.id}
                        aria-label={"Connect " + catalog[n.k][0]}
                        {...bind({ wire: n.id }, () => {
                          clear();
                          start(n.id);
                        })}
                      />
                    )}
                    <span>
                      {n.off
                        ? "OFFLINE"
                        : frame.events
                            .filter((e) => e.at === n.id)
                            .map((e) => e.msg)
                            .at(-1) || ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="guide">
            <span>{guide}</span>
            {active && (
              <>
                <small>
                  ${catalog[active.k][1]} · ${catalog[active.k][2]}/mo
                </small>
                <button
                  onClick={() =>
                    change({
                      ...g,
                      nodes: g.nodes.map((n) =>
                        n === active ? { ...n, off: !n.off } : n,
                      ),
                    })
                  }
                >
                  {active.off ? "Repair" : "Fail"}
                </button>
                {!["api", "split", "reply"].includes(active.k) && (
                  <button
                    onClick={() => {
                      pack(active.id);
                      say("");
                    }}
                  >
                    Package
                  </button>
                )}
                <button
                  onClick={() => safe(() => change(remove(g, active.id)))}
                >
                  Remove
                </button>
              </>
            )}
            {circuit && (
              <button
                onClick={() =>
                  change({ ...g, edges: g.edges.filter((e) => e !== circuit) })
                }
              >
                Disconnect
              </button>
            )}
            {(message || source !== null || from !== null) && (
              <button onClick={clear}>Cancel</button>
            )}
          </div>
          <div className="bar">
            <button
              className="play"
              onClick={() => {
                clear();
                pause(!paused);
              }}
            >
              {paused ? "▶ Play" : "Ⅱ Pause"}
            </button>
            <button
              onClick={() => {
                reset();
              }}
            >
              ↻ Replay
            </button>
            <button
              onClick={() => {
                pause(true);
                seek((t + 1) % frames.length);
              }}
            >
              Step
            </button>
            <input
              aria-label="Timeline"
              type="range"
              min={0}
              max={frames.length - 1}
              value={t}
              onChange={(e) => {
                seek(+e.target.value);
                pause(true);
              }}
            />
            <small>
              Tick {t + 1}/{frames.length}
            </small>
          </div>
        </article>
      </div>
      <div className="report">
        <section>
          <small>
            CUSTOMER TRACE　/　{frame.passed} OK · {frame.errors} FAILED
          </small>
          <div className="people">
            {frame.customers.map((c, i) => (
              <button
                key={i}
                onClick={() => {
                  clear();
                  pause(true);
                  follow(trace === i ? null : i);
                  focus(c.at < 1 ? null : c.at);
                  say(c.name + " · " + verdict(c));
                }}
              >
                <i style={{ background: buyers[i] }} />
                {c.name} · {c.key}
                <em>{verdict(c)}</em>
              </button>
            ))}
          </div>
          {trace !== null && (
            <div className="eventList">
              <small>
                {frame.customers[trace].name} · select an event to inspect
              </small>
              <div className="chips">
                {frames.map((step, j) => {
                  const e = step.events.find((v) => v.id === trace);
                  return e ? (
                    <button
                      key={j}
                      aria-pressed={j === t}
                      onClick={() => {
                        pause(true);
                        seek(j);
                        focus(e.at < 1 ? null : e.at);
                        say(frame.customers[trace].name + " · " + e.msg);
                      }}
                    >
                      {j + 1} · {e.msg}
                    </button>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </section>
        <section>
          <small>DISCOVERED　/　{end.skills.length}</small>
          <div className="chips">
            {end.skills.length
              ? end.skills.map((v) => <b key={v}>{v}</b>)
              : "No capabilities yet"}
          </div>
          <p>
            {frame.writes.length} writes · {frame.alerts} alerts · {frame.hits}{" "}
            cache hits · {frame.sales} charges · {frame.visits} visits
          </p>
          {job === 0 && (
            <div className="ledger">
              {frame.writes.map((v, i) => (
                <span
                  className={
                    frame.writes.filter((x) => x === v).length > 1
                      ? "conflict"
                      : ""
                  }
                  key={i}
                >
                  {v}
                </span>
              ))}
            </div>
          )}
          <div className="statusLine">
            {pass
              ? "All cases passed. Review Delivery or try a different load."
              : waveOK
                ? review.blocker
                : cause}
          </div>
        </section>
      </div>
      {drag?.keys && (
        <div className="ghost" style={{ left: drag.x, top: drag.y }}>
          {catalog[drag.keys[0]][0]}
        </div>
      )}
    </main>
  );
}
declare const __GUILD_STYLE__: string;
function go(view: string) {
  location.hash = view;
}
const guild = location.hash === "#hq" || (!hosted && !location.hash);
if (guild) document.querySelector("style")!.textContent = __GUILD_STYLE__;
window.addEventListener("hashchange", () => location.reload());
createRoot(document.getElementById("app")!).render(
  guild ? (
    <GuildGame
      office={
        hosted ? (
          <button onClick={() => window.close()}>← Room</button>
        ) : (
          <button onClick={() => go("office")}>← Office</button>
        )
      }
    />
  ) : (
    <App />
  ),
);
