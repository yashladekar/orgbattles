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
  | { type: "DEMAND_ARRIVED"; featureId: string }
  | { type: "FEATURE_BUILD_STARTED"; featureId: string }
  | { type: "FEATURE_BUILD_COMPLETED"; featureId: string }
  | { type: "FEATURE_SHIPPED"; featureId: string }
  | { type: "BUG_FILED"; bugId: number }
  | { type: "BUG_FIXED"; bugId: number }
  | { type: "BUG_ESCAPED"; bugId: number }
  | { type: "RIVAL_CAMPAIGN_STARTED"; rivalId: string }
  | { type: "CAMPAIGN_STARTED" }
  | { type: "CAMPAIGN_ENDED" }
  | { type: "CONTRACT_OFFERED"; contractId: string }
  | { type: "CONTRACT_EXPIRED"; contractId: string }
  | { type: "CONTRACT_ACCEPTED"; contractId: string }
  | { type: "CONTRACT_COMPLETED"; contractId: string }
  | { type: "CONTRACT_FAILED"; contractId: string }
  | { type: "GAME_VICTORY"; score: number }
  | { type: "GAME_DEFEAT"; reason: "crash" | "trust" };
