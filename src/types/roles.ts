import type { UserCommand } from "./commands";

export type RoleId = "architect" | "pm" | "growth";

export interface RoleDef {
  id: RoleId;
  name: string;
  description: string;
  commands: Array<UserCommand["type"]>;
}
