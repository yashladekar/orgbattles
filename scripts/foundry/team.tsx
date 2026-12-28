import { useState, useEffect, useRef } from "react";
import { briefs, type Graph } from "./engine";
import { stages, requirement, requests, career } from "./career";
export const hosted = document.documentElement.dataset.room === "yes";
const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), (v) =>
  v.toString(16).padStart(2, "0"),
).join("");
type Peer = { id: string; desk: number; job: number };
type Snapshot = {
  revision: number;
  graph: Graph;
  rush: boolean;
  stage: number;
  by: string;
  shipped: boolean;
};
type Room = {
  earned: number;
  skills: string[];
  peers: Peer[];
  board?: Snapshot;
  wins: number[];
};
export function useTeam(job: number, desk: number) {
  const [view, show] = useState<{ job: number; room: Room }>();
  const [message, notify] = useState("");
  const [baseline, update] = useState([0, 0, 0, 0]);
  function mark(v: number) {
    update((values) => values.map((a, i) => (i === job ? v : a)));
  }
  const room = view?.job === job ? view.room : undefined;
  const seq = useRef(0);
  async function send(extra?: Partial<Snapshot>) {
    const ticket = ++seq.current;
    try {
      const res = await fetch(location.pathname, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, job, desk, ...extra }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok && res.status !== 409) throw Error();
      const result: Room = await res.json();
      if (extra && res.ok) {
        mark(result.board!.revision);
        notify(extra.shipped ? "Team release verified." : "Design shared.");
      }
      if (res.status === 409)
        notify("A teammate shared a newer design. Load it before sharing.");
      if (ticket === seq.current) {
        show({ job, room: result });
        if (!extra)
          notify((old) => (old.startsWith("Disconnected") ? "" : old));
      }
    } catch {
      if (ticket === seq.current)
        notify("Disconnected or rejected. Check the room and retry.");
    }
  }
  useEffect(() => {
    if (!hosted) return;
    const poll = () => void send();
    const first = setTimeout(poll, 0),
      timer = setInterval(poll, 1600);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
    // Polling sends only presence. Design changes require a deliberate handoff.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job, desk]);
  return {
    room,
    message,
    base: baseline[job],
    accept: (v: number) => {
      mark(v);
      notify("Loaded team design. Undo restores your draft.");
    },
    send,
  };
}
export function Team({
  team,
  stations,
  g,
  rush,
  stage,
  load,
  canShip,
  blocker,
  job,
}: {
  team: ReturnType<typeof useTeam>;
  stations: string[];
  g: Graph;
  rush: boolean;
  stage: number;
  load: (snapshot: Snapshot) => void;
  canShip: boolean;
  blocker: string;
  job: number;
}) {
  if (!hosted) return null;
  const { room, message, base, send, accept } = team;
  const earned = room ? career([room.earned], room.skills) : null;
  const snap = room?.board,
    behind = !!snap && snap.revision !== base;
  const publish = (shipped: boolean) =>
    send({ graph: g, rush, stage, shipped, revision: base });
  return (
    <div className="team">
      <b>
        ● Dev {id.slice(0, 3)} ·{" "}
        {room ? room.peers.length + 1 + " online" : "Connecting"}
      </b>
      {earned && (
        <span title={room?.skills.join(" · ")}>
          Room Lv. {earned.level} · {earned.xp} XP · {room?.skills.length}{" "}
          skills
        </span>
      )}
      {room?.peers.map((p) => (
        <span key={p.id}>
          {p.id.slice(0, 3)} · {stations[p.desk] ?? "Floor"} ·{" "}
          {briefs[p.job][0]}
        </span>
      ))}
      {room && (
        <span>
          Team · {room.wins[job]}/4 ·{" "}
          {room.wins[job] === 4
            ? "Complete"
            : (stage >= 2 ? requests[job] + " " : "") + requirement(job, stage)}
        </span>
      )}
      {room && room.wins[job] < 4 && blocker && blocker !== requests[job] && (
        <span>{blocker}</span>
      )}
      {snap && (
        <span>
          v{snap.revision} · {snap.by.slice(0, 3)} · {stages[snap.stage]}{" "}
          {snap.shipped ? "✓ shipped" : ""}
        </span>
      )}
      {behind && snap ? (
        <button
          onClick={() => {
            load(snap);
            accept(snap.revision);
          }}
        >
          Load team design
        </button>
      ) : (
        <button disabled={!room} onClick={() => publish(false)}>
          Share design
        </button>
      )}
      {room && !behind && canShip && (
        <button onClick={() => publish(true)}>Ship for team</button>
      )}
      <span role="status">{message}</span>
    </div>
  );
}
