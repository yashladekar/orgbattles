import type { PlaceableNodeKind } from "./nodes";

export type UserCommand =
  | { type: "PLACE_NODE"; kind: PlaceableNodeKind }
  | { type: "REMOVE_NODE"; nodeId: number }
  | { type: "SHIP_FEATURE" }
  | { type: "RESTART"; seed?: number };
