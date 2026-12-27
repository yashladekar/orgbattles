import type { TickContext } from "../context";
import type { ContractOfferState } from "@/types";
import { CONTRACTS, RIVAL_CLANS, WORLD_SPEC } from "@/registries/world";

export function worldSystem(ctx: TickContext): void {
  const { state } = ctx;
  const world = state.world;
  const tps = ctx.tps;

  // Rival guilds grow all round; momentum windows spike their rate.
  for (const rivalState of world.rivals) {
    const spec = RIVAL_CLANS.find((r) => r.id === rivalState.id);
    if (!spec) continue;
    const momentum = spec.momentum;
    if (
      momentum &&
      !rivalState.momentumStarted &&
      state.tick === momentum.atSec * tps
    ) {
      rivalState.momentumStarted = true;
      rivalState.momentumTicksLeft = momentum.durationSec * tps;
      ctx.events.emit({ type: "RIVAL_CAMPAIGN_STARTED", rivalId: spec.id });
    }
    let rate = spec.baseRatePerTick;
    if (rivalState.momentumTicksLeft > 0) {
      if (momentum) rate *= momentum.mult;
      rivalState.momentumTicksLeft--;
    }
    rivalState.accumulator += rate;
    while (rivalState.accumulator >= 1) {
      rivalState.accumulator -= 1;
      rivalState.users++;
    }
  }

  // Campaign timer.
  if (world.campaign) {
    world.campaign.ticksLeft--;
    if (world.campaign.ticksLeft <= 0) {
      world.campaign = null;
      ctx.events.emit({ type: "CAMPAIGN_ENDED" });
    }
  }

  // Cash income from served users (cache-absorbed users count too).
  world.cash +=
    (ctx.counters.servedThisTick + ctx.counters.absorbedThisTick) *
    WORLD_SPEC.incomePerServed;

  // Contract offers arrive on schedule.
  for (const contract of CONTRACTS) {
    if (state.tick !== contract.offeredAtSec * tps) continue;
    const seen =
      world.offers.some((o) => o.id === contract.id) ||
      world.activeContract?.id === contract.id ||
      world.completedContracts.includes(contract.id);
    if (seen) continue;
    world.offers.push({
      id: contract.id,
      offeredAtTick: state.tick,
      expiresAtTick: state.tick + contract.offerWindowSec * tps,
    });
    ctx.events.emit({ type: "CONTRACT_OFFERED", contractId: contract.id });
  }

  // Expire unclaimed offers.
  const keptOffers: ContractOfferState[] = [];
  for (const offer of world.offers) {
    if (state.tick >= offer.expiresAtTick) {
      ctx.events.emit({ type: "CONTRACT_EXPIRED", contractId: offer.id });
    } else {
      keptOffers.push(offer);
    }
  }
  world.offers = keptOffers;

  // Active contract resolution.
  if (world.activeContract) {
    const active = world.activeContract;
    active.ticksLeft--;
    if (active.ticksLeft <= 0) {
      const spec = CONTRACTS.find((c) => c.id === active.id);
      const progress = state.resources.usersServed - active.startUsers;
      if (spec && progress >= active.targetUsers) {
        world.cash += spec.payoutCash;
        world.contractScoreBonus += spec.scoreBonus;
        world.completedContracts.push(spec.id);
        ctx.events.emit({ type: "CONTRACT_COMPLETED", contractId: spec.id });
      } else {
        state.resources.trust = Math.max(
          0,
          state.resources.trust - WORLD_SPEC.contractFailTrustPenalty,
        );
        ctx.events.emit({ type: "CONTRACT_FAILED", contractId: active.id });
        ctx.events.emit({ type: "TRUST_CHANGED", trust: state.resources.trust });
      }
      world.activeContract = null;
    }
  }

  // Guild ranking (ties favor the player).
  let ahead = 0;
  for (const rivalState of world.rivals) {
    if (rivalState.users > state.resources.usersServed) ahead++;
  }
  world.rank = ahead + 1;
}
