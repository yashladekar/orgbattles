"use client";

import type { ShiftRewardDelta, SimulationState } from "@/types";
import { TICKS_PER_SEC } from "@/simulation/constants";
import { FEATURE_DEFS } from "@/registries/features";
import { WORLD_SPEC } from "@/registries/world";
import { heatColor } from "@/renderer/CanvasRenderer";
import { PALETTE } from "@/renderer/palette";

interface HudProps {
  snapshot: SimulationState;
  onRestart: () => void;
  onReturnToHq: () => void;
  peakHeat: number;
  lastDelta: ShiftRewardDelta | null;
}

function RewardRow({ delta }: { delta: ShiftRewardDelta | null }) {
  if (!delta) return null;
  if (delta.users === 0 && delta.cash === 0 && delta.trophies === 0) return null;
  return (
    <div className="result-rewards">
      {delta.users > 0 && <span className="reward reward-users">+{delta.users} users</span>}
      {delta.cash > 0 && <span className="reward reward-cash">+${delta.cash}</span>}
      {delta.trophies !== 0 && (
        <span className={`reward reward-trophies ${delta.trophies < 0 ? "neg" : ""}`}>
          {delta.trophies > 0 ? `+${delta.trophies}` : delta.trophies} trophies
        </span>
      )}
    </div>
  );
}

function IconClock() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function IconFlame({ color }: { color: string }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3c1 3 4 4.5 4 8a4 4 0 1 1-8 0c0-1.5.6-2.6 1.4-3.5C10 9 11 7 12 3z" />
    </svg>
  );
}

function IconShield() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    </svg>
  );
}

function IconStar() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3l2.5 6 6 .5-4.5 4 1.5 6.5L12 16.8 6.5 20 8 13.5 3.5 9.5l6-.5L12 3z" />
    </svg>
  );
}

function SegBar({ value, max, color }: { value: number; max: number; color: string }) {
  const segs = 12;
  const filled = Math.round(Math.max(0, Math.min(1, value / max)) * segs);
  return (
    <div className="seg-bar">
      {Array.from({ length: segs }).map((_, i) => (
        <span
          key={i}
          className="seg"
          style={{
            background: i < filled ? color : "rgba(232,240,250,0.09)",
            boxShadow: i < filled ? `0 0 6px ${color}` : "none",
          }}
        />
      ))}
    </div>
  );
}

export function Hud({ snapshot, onRestart, onReturnToHq, peakHeat, lastDelta }: HudProps) {
  const s = snapshot;
  const secsLeft = Math.max(0, Math.ceil((s.totalTicks - s.tick) / TICKS_PER_SEC));
  const surge = s.wave.intensity > 1.5 && s.phase === "running";
  const heatPct = Math.round(s.server.heat);
  const hColor = heatColor(s.server.heat / 100);
  const tColor = s.resources.trust > 50 ? PALETTE.cyan : s.resources.trust > 25 ? PALETTE.amber : PALETTE.red;
  const rankBonus =
    WORLD_SPEC.rankBonuses[
      Math.max(0, Math.min(WORLD_SPEC.rankBonuses.length - 1, s.world.rank - 1))
    ];
  const worldMult = (1 + s.world.contractScoreBonus) * rankBonus;
  const score =
    s.phase === "running"
      ? Math.round(s.resources.usersServed * s.product.scoreMultiplier * worldMult)
      : Math.round(s.resources.score);

  return (
    <>
      <div className="hud-top">
        <div className="hud-panel">
          <div className="hud-row">
            <span className="hud-icon" style={{ color: PALETTE.cyan }}>
              <IconClock />
            </span>
            <span className="hud-label">SURVIVE</span>
          </div>
          <div className="hud-big">{secsLeft}s</div>
          <div className="hud-chips">
            {s.product.shipped.map((id) => {
              const def = FEATURE_DEFS[id];
              if (!def) return null;
              return (
                <span key={id} className="hud-chip" style={{ color: def.color, borderColor: def.color }}>
                  {def.name}
                </span>
              );
            })}
            {s.product.scoreMultiplier > 1 && (
              <span className="hud-chip hud-chip-mult">x{s.product.scoreMultiplier.toFixed(2)}</span>
            )}
          </div>
        </div>

        <div className="hud-panel hud-panel-grow">
          <div className="hud-row">
            <span className="hud-icon">
              <IconFlame color={hColor} />
            </span>
            <span className="hud-label">SERVER HEAT</span>
            <span className="hud-value" style={{ color: hColor }}>
              {heatPct}%
            </span>
          </div>
          <SegBar value={s.server.heat} max={100} color={hColor} />
        </div>

        <div className="hud-panel hud-panel-grow">
          <div className="hud-row">
            <span className="hud-icon" style={{ color: tColor }}>
              <IconShield />
            </span>
            <span className="hud-label">TRUST</span>
            <span className="hud-value" style={{ color: tColor }}>
              {Math.round(s.resources.trust)}
            </span>
          </div>
          <SegBar value={s.resources.trust} max={100} color={tColor} />
        </div>

        <div className="hud-panel">
          <div className="hud-row">
            <span className="hud-icon" style={{ color: PALETTE.emerald }}>
              <IconStar />
            </span>
            <span className="hud-label">SCORE</span>
          </div>
          <div className="hud-big hud-score-num">{score}</div>
          <div className="hud-sub">
            served {s.resources.usersServed} · ${Math.round(s.world.cash)} · #{s.world.rank}
          </div>
        </div>
      </div>

      {surge && <div className="surge-banner">VIRAL SURGE — INCOMING TRAFFIC SPIKE!</div>}

      {s.phase === "victory" && (
        <div className="overlay">
          <div className="result-panel">
            <div className="overlay-title overlay-victory">SYSTEM SURVIVED</div>
            <div className="result-score">{Math.round(s.resources.score)}</div>
            <div className="result-stats">
              <div>
                <span>users served</span>
                <b>{s.resources.usersServed}</b>
              </div>
              <div>
                <span>features shipped</span>
                <b>{s.product.shipped.length}</b>
              </div>
              <div>
                <span>peak heat</span>
                <b>{Math.round(peakHeat)}%</b>
              </div>
              <div>
                <span>rank</span>
                <b>#{s.world.rank}</b>
              </div>
            </div>
            <RewardRow delta={lastDelta} />
            <div className="result-buttons">
              <button className="restart-button" onClick={onReturnToHq}>
                RETURN TO HQ
              </button>
              <button className="restart-button secondary" onClick={onRestart}>
                NEXT SHIFT
              </button>
            </div>
          </div>
        </div>
      )}

      {s.phase === "defeat" && (
        <div className="overlay">
          <div className="result-panel">
            <div className="overlay-title overlay-defeat">SYSTEM DOWN</div>
            <div className="overlay-reason">
              {s.defeatReason === "crash"
                ? "The Server overheated and crashed."
                : "Users lost trust and left."}
            </div>
            <div className="result-stats">
              <div>
                <span>users served</span>
                <b>{s.resources.usersServed}</b>
              </div>
              <div>
                <span>peak heat</span>
                <b>{Math.round(peakHeat)}%</b>
              </div>
              <div>
                <span>rank</span>
                <b>#{s.world.rank}</b>
              </div>
            </div>
            <RewardRow delta={lastDelta} />
            <div className="result-buttons">
              <button className="restart-button" onClick={onReturnToHq}>
                RETURN TO HQ
              </button>
              <button className="restart-button secondary" onClick={onRestart}>
                RETRY SHIFT
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
