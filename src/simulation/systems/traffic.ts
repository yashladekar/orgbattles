import type { TickContext } from "../context";
import { WORLD_SPEC } from "@/registries/world";

export function trafficSystem(ctx: TickContext): void {
  const { state, spec, tps } = ctx;
  const wave = state.wave;

  const sec = state.tick / tps;
  let phaseIndex = wave.phaseIndex;
  while (phaseIndex < spec.phases.length && sec > spec.phases[phaseIndex].untilSec) {
    phaseIndex++;
  }
  if (phaseIndex >= spec.phases.length) {
    phaseIndex = spec.phases.length - 1;
  }

  if (phaseIndex !== wave.prevPhaseIndex) {
    const prevName = spec.phases[wave.prevPhaseIndex]?.name;
    const nextName = spec.phases[phaseIndex]?.name;
    if (nextName === "surge") {
      wave.surgeStarted = true;
      ctx.events.emit({ type: "TRAFFIC_SURGE_STARTED" });
    }
    if (prevName === "surge") {
      ctx.events.emit({ type: "TRAFFIC_SURGE_ENDED" });
    }
    wave.prevPhaseIndex = phaseIndex;
  }
  wave.phaseIndex = phaseIndex;
  wave.intensity = spec.phases[phaseIndex].intensity;

  const campaignBoost = state.world.campaign ? WORLD_SPEC.campaignBoost : 0;
  const boost = (1 + state.product.trafficBoost) * (1 + campaignBoost);
  const spawnRate = (spec.baseSpawnPerSec * wave.intensity * boost) / tps;
  wave.spawnAccumulator += spawnRate;

  while (wave.spawnAccumulator >= 1) {
    wave.spawnAccumulator -= 1;
    const kind = ctx.rng() < spec.repeatShare ? "repeat" : "new";
    const speed =
      spec.minSpeed + ctx.rng() * (spec.maxSpeed - spec.minSpeed);
    const id = state.nextId++;
    state.packets.push({
      id,
      kind,
      progress: 0,
      speedPerTick: speed,
      status: "traveling",
      processTicksLeft: 0,
    });
    ctx.events.emit({ type: "PACKET_SPAWNED", packetId: id });
  }
}
