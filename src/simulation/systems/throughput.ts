import type { TickContext } from "../context";
import { getCacheSpec, getCapacity, getServerSpec, hasPlacedNode } from "../context";

export function throughputSystem(ctx: TickContext): void {
  const { state, counters } = ctx;
  const serverPos = state.pipe.serverPos;
  const serverSpec = getServerSpec(ctx);
  const capacity = getCapacity(ctx);
  const hasCache = hasPlacedNode(ctx, "cache");
  const down = state.server.onFire || state.server.crashed;

  if (hasCache) {
    state.cacheAccumulator +=
      getCacheSpec(ctx).capacityPerTick * ctx.config.cacheCapacityMul;
  } else {
    state.cacheAccumulator = 0;
  }

  // Instant-service capacity accumulates in a small token bank so bursty
  // arrivals average out instead of hitting a hard per-tick cliff.
  const tokenCap = capacity * serverSpec.tokenBankTicks;
  state.server.capacityTokens = Math.min(tokenCap, state.server.capacityTokens + capacity);

  // Pass 1: drain the server queue (packets being processed).
  let queueOccupancy = 0;
  for (const packet of state.packets) {
    if (packet.status !== "processing") continue;
    packet.processTicksLeft--;
    if (packet.processTicksLeft <= 0) {
      packet.status = "served";
      packet.progress = serverPos + packet.speedPerTick;
      counters.servedThisTick++;
      state.resources.usersServed++;
      ctx.events.emit({ type: "PACKET_SERVED", packetId: packet.id });
    } else {
      queueOccupancy++;
    }
  }

  // Pass 2: move packets, admit at the server gate, finish served packets.
  const remaining: typeof state.packets = [];
  for (const packet of state.packets) {
    if (packet.status === "processing") {
      remaining.push(packet);
      continue;
    }

    if (packet.status !== "traveling" && packet.status !== "served") {
      remaining.push(packet);
      continue;
    }

    packet.progress += packet.speedPerTick;

    if (packet.status === "served") {
      if (packet.progress < 1) {
        remaining.push(packet);
      }
      continue;
    }

    if (packet.progress < serverPos) {
      remaining.push(packet);
      continue;
    }

    if (packet.progress >= 1) {
      continue;
    }

    // Packet reached the server gate for the first time.
    if (down) {
      counters.failedThisTick++;
      ctx.events.emit({ type: "PACKET_FAILED", packetId: packet.id, progress: serverPos });
      continue;
    }

    if (packet.kind === "repeat" && hasCache && state.cacheAccumulator >= 1) {
      state.cacheAccumulator -= 1;
      counters.absorbedThisTick++;
      state.resources.usersServed++;
      ctx.events.emit({ type: "PACKET_ABSORBED", packetId: packet.id, progress: serverPos });
      continue;
    }

    if (state.server.capacityTokens >= 1) {
      state.server.capacityTokens -= 1;
      packet.status = "served";
      counters.servedThisTick++;
      state.resources.usersServed++;
      ctx.events.emit({ type: "PACKET_SERVED", packetId: packet.id });
      remaining.push(packet);
    } else if (queueOccupancy < serverSpec.queueCapacity) {
      queueOccupancy++;
      packet.status = "processing";
      packet.processTicksLeft = ctx.spec.processDelayTicks;
      packet.progress = serverPos;
      remaining.push(packet);
      counters.overloadedThisTick++;
    } else {
      counters.failedThisTick++;
      counters.overloadedThisTick++;
      ctx.events.emit({ type: "PACKET_FAILED", packetId: packet.id, progress: serverPos });
    }
  }

  state.packets = remaining;
}
