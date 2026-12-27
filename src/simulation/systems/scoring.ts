import type { TickContext } from "../context";
import { WORLD_SPEC } from "@/registries/world";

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
    const rankIndex = Math.max(
      0,
      Math.min(WORLD_SPEC.rankBonuses.length - 1, state.world.rank - 1),
    );
    resources.score =
      resources.usersServed *
      state.product.scoreMultiplier *
      (1 + state.world.contractScoreBonus) *
      WORLD_SPEC.rankBonuses[rankIndex];
    state.phase = "victory";
    ctx.events.emit({ type: "GAME_VICTORY", score: resources.score });
  }
}
