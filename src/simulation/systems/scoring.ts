import type { TickContext } from "../context";

export function scoringSystem(ctx: TickContext): void {
  const { state, counters, spec } = ctx;
  const resources = state.resources;

  if (counters.failedThisTick > 0) {
    resources.trust = Math.max(0, resources.trust - counters.failedThisTick * spec.trustLossPerFail);
    ctx.events.emit({ type: "TRUST_CHANGED", trust: resources.trust });
  } else if (!state.server.onFire && resources.trust > 0) {
    resources.trust = Math.min(spec.trustStart, resources.trust + spec.trustRecoverPerTick);
  }

  if (resources.trust <= 0 && state.phase === "running") {
    state.phase = "defeat";
    state.defeatReason = "trust";
    ctx.events.emit({ type: "GAME_DEFEAT", reason: "trust" });
    return;
  }

  if (state.tick >= state.totalTicks && state.phase === "running") {
    resources.score =
      resources.usersServed *
      (resources.featureShipped ? spec.featureScoreMultiplier : 1);
    state.phase = "victory";
    ctx.events.emit({ type: "GAME_VICTORY", score: resources.score });
  }
}
