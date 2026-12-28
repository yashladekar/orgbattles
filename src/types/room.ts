import type { Plan } from "./studio";
export type Seat = "Lead" | "Developer" | "Operations" | "QA";
export type Side = 0 | 1;
export type Intent =
  | "product"
  | "create"
  | "join"
  | "read"
  | "publish"
  | "verify"
  | "ship"
  | "leave";
export interface RequestData {
  action: Intent;
  operation?: import("../studio/products").Operation;
  productRevision?: number;
  code?: string;
  token?: string;
  role?: Seat;
  chapter?: number;
  plan?: Plan;
  revision?: number;
}
export interface ResponseData {
  bid?: number;
  rivalReady: boolean;
  rivalLive: boolean;
  product: import("../studio/products").Product;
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
