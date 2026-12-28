export type Block =
  "inspect" | "hold" | "write" | "receipt" | "atomic" | "release" | "verify";
export interface Plan {
  steps: Block[];
  apps: number;
  cache: boolean;
  queue: number;
  hire: "solo" | "ops" | "qa";
  fee: number;
  days: number;
}
export interface Frame {
  lane: number;
  holds: Record<string, string>;
  outcome: "waiting" | "ticket" | "stopped" | "receipt";
  event: string;
  detail: string;
  fault: boolean;
  position: number;
  claims: string[];
}
export interface Check {
  title: string;
  pass: boolean;
  why: string;
  frames: Frame[];
}
export interface StudioSave {
  product: import("../studio/products").Product;
  drafts: Plan[];
  portfolio: { chapter: number; plan: Plan }[];
  templates: Plan[];
}
