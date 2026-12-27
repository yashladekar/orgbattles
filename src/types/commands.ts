import type { PlaceableNodeKind } from "./nodes";

export type UserCommand =
  | { type: "PLACE_NODE"; kind: PlaceableNodeKind }
  | { type: "REMOVE_NODE"; nodeId: number }
  | { type: "START_BUILD"; featureId: string }
  | { type: "SHIP_FEATURE" }
  | { type: "FIX_BUG"; bugId: number }
  | { type: "LAUNCH_CAMPAIGN" }
  | { type: "ACCEPT_CONTRACT"; contractId: string }
  | { type: "RESTART"; seed?: number };
