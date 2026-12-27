import type { RoleDef, RoleId } from "@/types";

export const ROLES: Record<RoleId, RoleDef> = {
  architect: {
    id: "architect",
    name: "Architect",
    description: "Drag Cache and Load Balancer nodes onto the pipe to keep the Server alive.",
    commands: ["PLACE_NODE", "REMOVE_NODE"],
  },
  pm: {
    id: "pm",
    name: "Product Manager",
    description: "Ship the feature when market demand appears — more traffic, bigger score.",
    commands: ["SHIP_FEATURE"],
  },
};
