import type { TickContext } from "../context";
import { getCacheSpec, getCapacity, getServerSpec, hasPlacedNode } from "../context";

export function throughputSystem(ctx: TickContext): void {
  const { state, counters } = ctx;
  const serverPos = state.pipe.serverPos;
  const serverSpec = getServerSpec(ctx);
  const capacity = getCapacity(ctx);
  const buffer = serverSpec.bufferPerTick;
  const hasCache = hasPlacedNode(ctx, "cache");
  const down = state.server.onFire || state.server.crashed;

  counters.cacheBudget = hasCache ? getCacheSpec(ctx).capacityPerTick : 0;

  const remaining: typeof state.packets = [];
  for (const packet of state.packets) {
    if (packet.status === "processing") {
      packet.processTicksLeft--;
      if (packet.processTicksLeft <= 0) {
        packet.status = "served";
        packet.progress = serverPos + packet.speedPerTick;
        counters.servedThisTick++;
        state.resources.usersServed++;
        ctx.events.emit({ type: "PACKET_SERVED", packetId: packet.id });
      }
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

    if (packet.kind === "repeat" && hasCache && counters.cacheBudget > 0) {
      counters.cacheBudget--;
      state.resources.usersServed++;
      ctx.events.emit({ type: "PACKET_ABSORBED", packetId: packet.id, progress: serverPos });
      continue;
    }

    counters.arrivals++;
    if (counters.arrivals <= capacity) {
      packet.status = "served";
      counters.servedThisTick++;
      state.resources.usersServed++;
      ctx.events.emit({ type: "PACKET_SERVED", packetId: packet.id });
      remaining.push(packet);
    } else if (counters.arrivals <= capacity + buffer) {
      packet.status = "processing";
      packet.processTicksLeft = ctx.spec.processDelayTicks;
      packet.progress = serverPos;
      remaining.push(packet);
    } else {
      counters.failedThisTick++;
      ctx.events.emit({ type: "PACKET_FAILED", packetId: packet.id, progress: serverPos });
    }
  }

  state.packets = remaining;
}
