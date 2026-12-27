import type { TickContext } from "../context";
import type { BugTicketState } from "@/types";
import { FEATURE_DEFS, PRODUCT_SPEC } from "@/registries/features";

export function productSystem(ctx: TickContext): void {
  const { state } = ctx;
  const product = state.product;
  const spec = PRODUCT_SPEC;

  // Customer demand cards arrive on the schedule.
  for (const entry of spec.demandSchedule) {
    const arrivalTick = entry.atSec * ctx.tps;
    if (state.tick !== arrivalTick) continue;
    if (product.shipped.includes(entry.featureId)) continue;
    if (product.buildSlots.some((s) => s?.featureId === entry.featureId)) continue;
    if (product.demands.some((d) => d.featureId === entry.featureId)) continue;
    product.demands.push({ featureId: entry.featureId, arrivedAtTick: state.tick });
    ctx.events.emit({ type: "DEMAND_ARRIVED", featureId: entry.featureId });
  }

  // Build progress in slots. ticksLeft reaching 0 means ready to ship.
  for (const slot of product.buildSlots) {
    if (!slot || slot.ticksLeft <= 0) continue;
    slot.ticksLeft--;
    if (slot.ticksLeft <= 0) {
      ctx.events.emit({ type: "FEATURE_BUILD_COMPLETED", featureId: slot.featureId });
    }
  }

  // Shipped features breed bugs; tech debt accelerates it.
  const baseRate = product.shipped.reduce(
    (sum, id) => sum + (FEATURE_DEFS[id]?.bugRatePerTick ?? 0),
    0,
  );
  if (baseRate > 0) {
    product.bugAccumulator += baseRate * (1 + spec.debtBugRateFactor * product.techDebt);
    while (product.bugAccumulator >= 1) {
      product.bugAccumulator -= 1;
      const bugId = state.nextId++;
      const pick = Math.floor(ctx.rng() * product.shipped.length);
      const featureId = product.shipped[Math.min(pick, product.shipped.length - 1)];
      product.bugs.push({
        id: bugId,
        featureId,
        ticksLeft: spec.bugSlaTicks,
        totalTicks: spec.bugSlaTicks,
      });
      ctx.events.emit({ type: "BUG_FILED", bugId });
    }
  }

  // Bugs waiting past their SLA escape to production and cost trust.
  const kept: BugTicketState[] = [];
  for (const bug of product.bugs) {
    bug.ticksLeft--;
    if (bug.ticksLeft <= 0) {
      state.resources.trust = Math.max(0, state.resources.trust - spec.bugTrustPenalty);
      ctx.events.emit({ type: "BUG_ESCAPED", bugId: bug.id });
      ctx.events.emit({ type: "TRUST_CHANGED", trust: state.resources.trust });
    } else {
      kept.push(bug);
    }
  }
  product.bugs = kept;
}
