export type DomainEvent =
  | { type: "PACKET_SPAWNED"; packetId: number }
  | { type: "PACKET_SERVED"; packetId: number }
  | { type: "PACKET_FAILED"; packetId: number; progress: number }
  | { type: "PACKET_ABSORBED"; packetId: number; progress: number }
  | { type: "SERVER_WARNING"; heat: number }
  | { type: "SERVER_ON_FIRE"; heat: number }
  | { type: "SERVER_CRASHED" }
  | { type: "TRUST_CHANGED"; trust: number }
  | { type: "TRAFFIC_SURGE_STARTED" }
  | { type: "TRAFFIC_SURGE_ENDED" }
  | { type: "MARKET_DEMAND_OPENED"; deadlineTick: number }
  | { type: "MARKET_DEMAND_EXPIRED" }
  | { type: "FEATURE_SHIPPED" }
  | { type: "GAME_VICTORY"; score: number }
  | { type: "GAME_DEFEAT"; reason: "crash" | "trust" };
