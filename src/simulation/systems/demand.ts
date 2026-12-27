import type { TickContext } from "../context";

export function demandSystem(ctx: TickContext): void {
  const { state, spec, tps } = ctx;
  const resources = state.resources;

  if (resources.featureShipped || state.phase !== "running") {
    return;
  }

  const openTick = spec.demandOpensAtSec * tps;

  if (!resources.demandOpen && state.tick >= openTick) {
    resources.demandOpen = true;
    resources.demandDeadlineTick = state.tick + spec.demandWindowSec * tps;
    ctx.events.emit({
      type: "MARKET_DEMAND_OPENED",
      deadlineTick: resources.demandDeadlineTick,
    });
    return;
  }

  if (
    resources.demandOpen &&
    resources.demandDeadlineTick !== null &&
    state.tick > resources.demandDeadlineTick
  ) {
    resources.demandOpen = false;
    resources.demandDeadlineTick = null;
    ctx.events.emit({ type: "MARKET_DEMAND_EXPIRED" });
  }
}
