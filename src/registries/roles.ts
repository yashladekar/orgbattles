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
    description: "Build features from customer demand, ship at the right moment, and squash bugs.",
    commands: ["START_BUILD", "SHIP_FEATURE", "FIX_BUG"],
  },
  growth: {
    id: "growth",
    name: "Growth",
    description: "Launch marketing waves and land B2B contracts to outgrow rival guilds.",
    commands: ["LAUNCH_CAMPAIGN", "ACCEPT_CONTRACT"],
  },
};
