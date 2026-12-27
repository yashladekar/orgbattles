"use client";

import type { SimulationState } from "@/types";
import { TICKS_PER_SEC } from "@/simulation/constants";
import { heatColor } from "@/renderer/CanvasRenderer";

interface HudProps {
  snapshot: SimulationState;
  onShip: () => void;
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

export function Hud({ snapshot, onShip, onRestart }: HudProps) {
  const s = snapshot;
  const secsLeft = Math.max(0, Math.ceil((s.totalTicks - s.tick) / TICKS_PER_SEC));
  const surge = s.wave.intensity > 1.5 && s.phase === "running";
  const demandSecsLeft =
    s.resources.demandDeadlineTick !== null
      ? Math.max(0, Math.ceil((s.resources.demandDeadlineTick - s.tick) / TICKS_PER_SEC))
      : 0;

  return (
    <>
      <div className="hud-top">
        <div className="hud-block">
          <span className="hud-timer">SURVIVE {secsLeft}s</span>
          {s.resources.featureShipped && <span className="hud-chip">FEATURE LIVE x1.5</span>}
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
            SCORE <b>{Math.round(s.resources.score)}</b>
          </span>
          <span className="hud-sub">served {s.resources.usersServed}</span>
        </div>
      </div>

      {surge && <div className="surge-banner">VIRAL SURGE — INCOMING TRAFFIC SPIKE!</div>}

      {s.resources.demandOpen && !s.resources.featureShipped && s.phase === "running" && (
        <div className="demand-card">
          <div className="demand-title">MARKET DEMAND — PM</div>
          <div className="demand-body">
            Users are begging for <b>Dark Mode</b>. Ship it now?
          </div>
          <div className="demand-hint">
            +30% traffic, <b>x1.5 final score</b> · expires in {demandSecsLeft}s
          </div>
          <button className="ship-button" onClick={onShip}>
            SHIP FEATURE
          </button>
        </div>
      )}

      {s.phase === "victory" && (
        <div className="overlay">
          <div className="overlay-title">SYSTEM SURVIVED</div>
          <div className="overlay-score">
            Score: <b>{Math.round(s.resources.score)}</b> users served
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
