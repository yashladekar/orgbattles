import type { Plan } from "./studio";
export type Seat = "Lead" | "Developer" | "Operations" | "QA";
export type Side = 0 | 1;
export type Intent =
  "create" | "join" | "read" | "publish" | "verify" | "ship" | "leave";
export interface RequestData {
  action: Intent;
  code?: string;
  token?: string;
  role?: Seat;
  chapter?: number;
  plan?: Plan;
  revision?: number;
}
export interface ResponseData {
  token: string;
  code: string;
  rivalCode?: string;
  side: Side;
  role: Seat;
  chapter: number;
  plan: Plan;
  revision: number;
  members: Seat[];
  signed: boolean;
  delivered: boolean;
  rivalDelivered: boolean;
  rivalScore?: number;
  log: string[];
}
