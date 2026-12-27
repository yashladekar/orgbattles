import type { TickContext } from "../context";
import { getCapacity, getServerSpec } from "../context";

export function heatSystem(ctx: TickContext): void {
  const { state, counters } = ctx;
  const server = state.server;
  const spec = getServerSpec(ctx);

  if (server.crashed) {
    return;
  }

  if (server.onFire) {
    server.fireTicksLeft--;
    if (server.fireTicksLeft <= 0) {
      server.crashed = true;
      state.phase = "defeat";
      state.defeatReason = "crash";
      ctx.events.emit({ type: "SERVER_CRASHED" });
      ctx.events.emit({ type: "GAME_DEFEAT", reason: "crash" });
    }
    return;
  }

  const overload = Math.max(0, counters.arrivals - getCapacity(ctx));
  server.heat += counters.servedThisTick * spec.heatPerPacket + overload * spec.heatPerOverload;
  server.heat -= spec.decayPerTick;
  server.heat = Math.max(0, Math.min(spec.maxHeat, server.heat));

  if (server.heat >= spec.maxHeat) {
    server.onFire = true;
    server.fireTicksLeft = spec.fireDurationTicks;
    ctx.events.emit({ type: "SERVER_ON_FIRE", heat: server.heat });
  } else if (!server.warned && server.heat >= spec.maxHeat * spec.warningHeatRatio) {
    server.warned = true;
    ctx.events.emit({ type: "SERVER_WARNING", heat: server.heat });
  }
}
