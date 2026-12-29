import { useState, useEffect } from "react";
import {
  type Diagram,
  restoreDiagram,
  example,
  graphKey,
  inspect,
  parts,
  libraries,
} from "./architecture";
import { incident, tickets, verifyRepair } from "./incidents";
import { perks } from "./battleModel";

const xy = (slot: number) => [
  (slot % 4) * 150 + 75,
  Math.floor(slot / 4) * 100 + 50,
];
export function Blueprint({
  lab,
  onResolved,
  deploy,
  back,
}: {
  lab?: number;
  onResolved?: () => void;
  deploy: (mask: number) => void;
  back: () => void;
}) {
  const [result, report] = useState<ReturnType<typeof verifyRepair> | null>(
    null,
  );
  const [g, set] = useState(() => {
    try {
      if (lab !== undefined) return incident(lab);
      return restoreDiagram(localStorage.getItem(graphKey));
    } catch {
      return example();
    }
  });
  const [selected, pick] = useState<number | null>(null);
  const [library, switchMode] = useState(false);
  const [from, link] = useState<number | null>(null);
  const [message, say] = useState(
    "Tap two stations to link or unlink. Drag stations to reposition.",
  );
  const [previous, undo] = useState<Diagram[]>([]);
  const [path, trace] = useState(0);
  const [tick, animate] = useState(-1);
  const r = inspect(g);
  const route = r.paths[path] || [];
  useEffect(() => {
    if (tick < 0) return;
    const id = setTimeout(
      () => animate(tick >= route.length - 1 ? -1 : tick + 1),
      520,
    );
    return () => clearTimeout(id);
  }, [tick, route.length]);
  function edit(next: Diagram) {
    undo([...previous.slice(-29), g]);
    set(next);
    report(null);
    pick(null);
    link(null);
    trace(0);
    animate(-1);
    try {
      if (lab !== undefined) {
        say("Test your changes or trace another path.");
        return;
      }
      localStorage.setItem(graphKey, JSON.stringify(next));
      say("Draft saved on this device.");
    } catch {
      say("Draft available in this tab only.");
    }
  }
  function place(slot: number, id = selected, isLibrary = library) {
    const n = parts.findIndex((_, i) => g.nodes[i] === slot);
    if (id !== null) {
      if (isLibrary) {
        if (n !== id) {
          say("Fit " + libraries[id] + " to " + parts[id] + ".");
          return;
        }
        edit({ ...g, installed: [...new Set([...g.installed, n])] });
      } else if (n === -1) edit({ ...g, nodes: { ...g.nodes, [id]: slot } });
      else say("Choose an empty tile.");
      return;
    }
    if (n === -1) {
      if (from !== null) edit({ ...g, nodes: { ...g.nodes, [from]: slot } });
      return;
    }
    if (from === null || from === n) {
      link(from === n ? null : n);
      say("Tap a destination to toggle its link, or an empty tile to move.");
      return;
    }
    const exists = g.links.some(([a, b]) => a === from && b === n);
    edit({
      ...g,
      links: exists
        ? g.links.filter(([a, b]) => a !== from || b !== n)
        : [...g.links, [from, n]],
    });
  }
  const ready = r.tools > 0 && !r.error;
  return (
    <div className="draft">
      {lab === undefined && (
        <div className="scout">
          <strong>Free build · {r.paths.length} routes</strong>
          <button onClick={back}>Guided build</button>
        </div>
      )}
      {lab !== undefined && (
        <>
          <p>{tickets[lab][1]}</p>
          <details>
            <summary>Show a hint</summary>
            <p>
              {
                [
                  "Follow both paths out of Checkout. Which one skips the cache?",
                  "Trace a search from the API. Look for a component that can find items without scanning the whole catalog.",
                  "Follow one incoming order. Is it waiting before or after the work that slows the system down?",
                ][lab]
              }
            </p>
            <details>
              <summary>Show the repair steps</summary>
              <p>{tickets[lab][2]}</p>
            </details>
          </details>
        </>
      )}
      <p className="repairFeedback" role="status">
        {result ? (result.ok ? "✓ Resolved · " : "") + result.text : message}
      </p>
      <div className="blueboard">
        {Array.from({ length: 12 }, (_, slot) => {
          const n = parts.findIndex((_, i) => g.nodes[i] === slot);
          return (
            <button
              key={slot}
              draggable={n >= 0}
              aria-label={n < 0 ? "Tile " + (slot + 1) : parts[n] + " station"}
              aria-pressed={n >= 0 && (from === n || route[tick] === n)}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", "n" + n)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const data = e.dataTransfer.getData("text/plain");
                if (/^[nl][0-7]$/.test(data))
                  place(slot, Number(data[1]), data[0] === "l");
              }}
              onClick={() => place(slot)}
            >
              {n < 0 ? "＋" : parts[n]}
              <small>
                {n >= 0 &&
                  (g.installed.includes(n) ? libraries[n] : "Fit library")}
              </small>
            </button>
          );
        })}
        <svg
          viewBox="0 0 600 300"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="nextNode"
              markerWidth="5"
              markerHeight="5"
              refX="4"
              refY="2.5"
              orient="auto"
            >
              <path d="M0 0L5 2.5 0 5Z" fill="#ffdd77" />
            </marker>
          </defs>
          {g.links.map(([a, b]) => {
            const [x, y] = xy(g.nodes[a]),
              [u, v] = xy(g.nodes[b]);
            const scale =
              1 / Math.max(Math.abs(u - x) / 56, Math.abs(v - y) / 33);
            return (
              <path
                key={a + "-" + b}
                d={`M${x + (u - x) * scale} ${y + (v - y) * scale} L${u - (u - x) * scale} ${v - (v - y) * scale}`}
                stroke={
                  route[tick] === a && route[tick + 1] === b
                    ? "#fff"
                    : "#6ce7d5"
                }
                strokeWidth="3"
                markerEnd="url(#nextNode)"
                className="rush"
              />
            );
          })}
        </svg>
      </div>
      <div className="chips">
        <button
          aria-pressed={!library}
          onClick={() => {
            switchMode(false);
            pick(null);
            link(null);
          }}
        >
          Parts
        </button>
        <button
          aria-pressed={library}
          onClick={() => {
            switchMode(true);
            pick(null);
            link(null);
          }}
        >
          Libraries
        </button>
        <button
          disabled={!previous.length}
          onClick={() => {
            edit(previous.at(-1)!);
            undo(previous.slice(0, -1));
          }}
        >
          Undo
        </button>
        <button
          disabled={from === null}
          onClick={() => {
            const nodes = { ...g.nodes };
            delete nodes[from!];
            edit({
              nodes,
              links: g.links.filter((edge) => !edge.includes(from!)),
              installed: g.installed.filter((id) => id !== from),
            });
          }}
        >
          Remove
        </button>
        <button onClick={() => edit({ nodes: {}, links: [], installed: [] })}>
          Clear
        </button>
      </div>
      <div className="chips">
        {(library ? libraries : parts).map((p, i) => (
          <button
            key={p}
            draggable
            aria-pressed={selected === i}
            onDragStart={(e) =>
              e.dataTransfer.setData("text/plain", (library ? "l" : "n") + i)
            }
            onClick={() => {
              link(null);
              pick(selected === i ? null : i);
              say(
                library
                  ? "Fit to " + parts[i] + "."
                  : "Choose an empty tile for " + p + ".",
              );
            }}
          >
            {p}
          </button>
        ))}
      </div>
      <p>{r.error || route.map((n) => parts[n]).join(" → ")}</p>
      <p>
        {ready
          ? "Guarded · " +
            perks
              .filter((_, i) => r.tools & (1 << i))
              .map((p) => p.name)
              .join(" + ")
          : "Fit Cache before Database, Index before Search or Queue before Checkout on every relevant path."}
      </p>
      <button
        disabled={!route.length}
        onClick={() => {
          if (tick < 0) animate(0);
        }}
      >
        Trace route {path + 1}
      </button>{" "}
      {r.paths.length > 1 && (
        <button
          onClick={() => {
            animate(-1);
            trace((path + 1) % r.paths.length);
          }}
        >
          Next path
        </button>
      )}{" "}
      {lab !== undefined ? (
        <>
          <button
            className="attack"
            onClick={() => {
              const check = verifyRepair(lab, g);
              report(check);
              if (check.ok) onResolved?.();
            }}
          >
            Check repair
          </button>{" "}
          <button onClick={() => edit(incident(lab))}>Reset lab</button>{" "}
          {result?.ok && (
            <button onClick={() => deploy(r.tools)}>Next incident</button>
          )}
        </>
      ) : (
        <button
          className="attack"
          disabled={!ready}
          onClick={() => deploy(r.tools)}
        >
          Deploy defense
        </button>
      )}
    </div>
  );
}
