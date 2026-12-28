import { useEffect, useState } from "react";
import { Blueprint } from "./Blueprint";
import { perks } from "./battleModel";
export const projectKey = "orgbattle.store.v1";
const sections = ["Storefront", "API", "Search", "Checkout", "Database"];
const libs = ["React", "Express", "Fuse.js", "Zod", "pg"];
const extra = ["lru-cache", "MiniSearch", "BullMQ"];
const trace = [
  "The customer opens the shop.",
  "The API receives a search request.",
  "The catalog returns matching products.",
  "Checkout validates the order.",
  "The database saves the order.",
];
export function Project({
  live,
  deploy,
  back,
}: {
  live: number;
  deploy: (n: number) => void;
  back: () => void;
}) {
  const [free, change] = useState(false);
  const [route, build] = useState<number[]>(live ? [0, 1, 2, 3, 4] : []);
  const [installed, install] = useState(live ? 31 : 0);
  const [tools, fit] = useState(live);
  const [picked, choose] = useState(-1);
  const [msg, tell] = useState(
    "Build a shop where a visitor can search, check out and save an order.",
  );
  const [pos, step] = useState(-1);
  const [tested, pass] = useState(false);
  const stage = route.length < 5 ? 0 : installed !== 31 ? 1 : 2;
  const palette = stage === 0 ? sections : stage === 1 ? libs : extra;
  useEffect(() => {
    if (pos < 0) return;
    const timer = setTimeout(() => {
      if (pos === 4) {
        step(-1);
        tell("Order saved. The project is ready for defense.");
        pass(true);
      } else step(pos + 1);
    }, 850);
    return () => clearTimeout(timer);
  }, [pos]);
  function put(id: number, i: number) {
    if (id < 0 || pos >= 0) return;
    choose(-1);
    if (stage === 0) {
      if (route.includes(id)) return;
      const next = [...route];
      next.splice(i, 0, id);
      build(next);
      tell(
        next.length === 5
          ? "Fit a library to each component. Tap a chip, then its target."
          : "Select the next part and tap a slot to insert it.",
      );
    } else if (stage === 1) {
      if (route[i] !== id) {
        tell(libs[id] + " belongs to " + sections[id] + ". Try that station.");
        return;
      }
      install(installed | (1 << id));
      tell(
        (installed | (1 << id)) === 31
          ? "Add one or two support tools, then trace an order."
          : libs[id] + " installed on " + sections[id] + ".",
      );
    } else {
      if (route[i] !== id + 1) {
        tell(extra[id] + " belongs to " + sections[id + 1] + ".");
        return;
      }
      const next = tools ^ (1 << id);
      if (next === 7) {
        tell("Only two support slots. Remove a fitted tool first.");
        return;
      }
      fit(next);
      tell((next & (1 << id) ? "Added " : "Removed ") + extra[id] + ".");
    }
    pass(false);
  }
  if (free) return <Blueprint back={() => change(false)} deploy={deploy} />;
  return (
    <div className="workbench">
      <div className="scout">
        <strong>Storefront · Developer</strong>
        <button onClick={() => change(true)}>Free build</button>
        <button onClick={back}>← Battle</button>
      </div>
      <p>{pos < 0 ? msg : trace[pos]}</p>
      <div className="steps">
        {sections.map((_, i) => {
          const n = route[i];
          return (
            <button
              key={i}
              className={pos === i ? "lit" : ""}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                put(picked, i);
              }}
              onClick={() => put(picked, i)}
            >
              <small>{i + 1}</small>
              {sections[n] ?? "+ Slot"}
              <small>{installed & (1 << n) ? libs[n] : ""}</small>
              <small>
                {n > 0 && n < 4 && tools & (1 << (n - 1)) ? extra[n - 1] : ""}
              </small>
            </button>
          );
        })}
      </div>
      <h3>
        {
          [
            "1 · Design the user flow",
            "2 · Implement each section",
            "3 · Protect up to two sections",
          ][stage]
        }
      </h3>
      <p>Drag a chip to its station or select it and tap the station.</p>
      <div className="chips">
        {palette.map((name, i) => (
          <button
            key={name}
            aria-pressed={picked === i}
            disabled={
              pos >= 0 ||
              (stage === 0
                ? route.includes(i)
                : stage === 1
                  ? !!(installed & (1 << i))
                  : false)
            }
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("text/plain", name);
              choose(i);
            }}
            onClick={() => choose(i)}
          >
            {stage === 2 && tools & (1 << i) ? "✓ " : ""}
            {name}
            {stage === 2 && (
              <small>
                {sections[i + 1]} · {perks[i].name}
              </small>
            )}
          </button>
        ))}
      </div>
      {stage === 2 && (
        <p>
          Each fitted tool halves the extra work from its event in this
          simulation. Fit it again to remove it.
        </p>
      )}
      <button
        disabled={pos >= 0 || !route.length}
        onClick={() => {
          build(route.slice(0, -1));
          install(0);
          fit(0);
          pass(false);
          choose(-1);
          tell("Last section removed. Reconnect your libraries.");
        }}
      >
        Undo section
      </button>{" "}
      {stage === 2 && (
        <button
          className="attack"
          disabled={!tools || pos >= 0}
          onClick={() => {
            const wrong = route.findIndex((n, i) => n !== i);
            if (wrong >= 0) {
              tell(
                "Order stopped at step " +
                  (wrong + 1) +
                  ". Expected " +
                  sections[wrong] +
                  ". Undo sections to fix the order.",
              );
              return;
            }
            if (tested) deploy(tools);
            else step(0);
          }}
        >
          {tested ? "Deploy defense" : "Trace order"}
        </button>
      )}
    </div>
  );
}
