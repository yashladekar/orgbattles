"use client";

import type { SimulationState } from "@/types";
import { TICKS_PER_SEC } from "@/simulation/constants";
import { FEATURE_DEFS } from "@/registries/features";
import { heatColor } from "@/renderer/CanvasRenderer";

interface HudProps {
  snapshot: SimulationState;
  onRestart: () => void;
}

function Bar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="hud-bar-block">
      <div className="hud-bar-label">
        <span>{label}</span>
        <span>{Math.round(value)}</span>
      </div>
      <div className="hud-bar-track">
        <div className="hud-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export function Hud({ snapshot, onRestart }: HudProps) {
  const s = snapshot;
  const secsLeft = Math.max(0, Math.ceil((s.totalTicks - s.tick) / TICKS_PER_SEC));
  const surge = s.wave.intensity > 1.5 && s.phase === "running";
  const score =
    s.phase === "running"
      ? Math.round(s.resources.usersServed * s.product.scoreMultiplier)
      : Math.round(s.resources.score);

  return (
    <>
      <div className="hud-top">
        <div className="hud-block">
          <span className="hud-timer">SURVIVE {secsLeft}s</span>
          <span className="hud-chips">
            {s.product.shipped.map((id) => {
              const def = FEATURE_DEFS[id];
              if (!def) return null;
              return (
                <span key={id} className="hud-chip" style={{ color: def.color }}>
                  {def.name}
                </span>
              );
            })}
            {s.product.scoreMultiplier > 1 && (
              <span className="hud-chip hud-chip-mult">
                x{s.product.scoreMultiplier.toFixed(2)}
              </span>
            )}
          </span>
        </div>
        <div className="hud-block hud-gauge">
          <Bar
            label="SERVER HEAT"
            value={s.server.heat}
            max={100}
            color={heatColor(s.server.heat / 100)}
          />
        </div>
        <div className="hud-block hud-gauge">
          <Bar label="TRUST" value={s.resources.trust} max={100} color="#5b8dd6" />
        </div>
        <div className="hud-block">
          <span className="hud-score">
            SCORE <b>{score}</b>
          </span>
          <span className="hud-sub">served {s.resources.usersServed}</span>
        </div>
      </div>

      {surge && <div className="surge-banner">VIRAL SURGE — INCOMING TRAFFIC SPIKE!</div>}

      {s.phase === "victory" && (
        <div className="overlay">
          <div className="overlay-title">SYSTEM SURVIVED</div>
          <div className="overlay-score">
            Score: <b>{Math.round(s.resources.score)}</b> users served
            {s.product.shipped.length > 0 && (
              <span>
                {" "}
                · shipped {s.product.shipped.length} feature
                {s.product.shipped.length > 1 ? "s" : ""}
              </span>
            )}
          </div>
          <button className="restart-button" onClick={onRestart}>
            PLAY AGAIN
          </button>
        </div>
      )}

      {s.phase === "defeat" && (
        <div className="overlay">
          <div className="overlay-title">SYSTEM DOWN</div>
          <div className="overlay-reason">
            {s.defeatReason === "crash"
              ? "The Server overheated and crashed."
              : "Users lost trust and left."}
          </div>
          <button className="restart-button" onClick={onRestart}>
            RETRY
          </button>
        </div>
      )}
    </>
  );
}
