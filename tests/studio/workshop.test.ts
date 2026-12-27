import { describe, it, expect } from "vitest";
import {
  starter,
  evaluate,
  runCase,
  decodePlan,
  deliver,
  blankSave,
} from "@/studio/workshop";
import type { Plan } from "@/types/studio";
const launch: Plan = {
  ...starter(2),
  steps: ["verify", "receipt", "release", "atomic"],
  cache: true,
  apps: 3,
  queue: 4,
  hire: "ops",
  days: 12,
};
describe("client acceptance", () => {
  it("shows a reproducible two-buyer race and supports different fixes", () => {
    const bad = runCase(starter(0), 0);
    expect(bad.pass).toBe(false);
    expect(bad.frames.at(-1)?.claims).toHaveLength(2);
    expect(runCase({ ...launch, steps: ["hold", "write"] }, 0).pass).toBe(true);
    expect(runCase({ ...launch, steps: ["atomic"] }, 0).pass).toBe(true);
    expect(runCase({ ...launch, steps: [] }, 0).pass).toBe(false);
  });
  it("requires an expired hold to become available again", () => {
    expect(runCase({ ...launch, steps: ["hold", "write"] }, 2).pass).toBe(
      false,
    );
    expect(
      runCase({ ...launch, steps: ["release", "hold", "write"] }, 2).pass,
    ).toBe(true);
  });
  it("returns the original receipt on a retry and rejects invalid access", () => {
    expect(runCase({ ...launch, steps: ["atomic", "receipt"] }, 3).pass).toBe(
      false,
    );
    expect(runCase(launch, 3).pass).toBe(true);
    expect(runCase({ ...launch, steps: ["atomic"] }, 4).pass).toBe(false);
    expect(runCase(launch, 4).pass).toBe(true);
  });
  it("models real queues, budget and milestones", () => {
    expect(evaluate(launch, 2).ok).toBe(true);
    expect(evaluate({ ...launch, apps: 1, queue: 0 }, 2).ok).toBe(false);
    expect(evaluate({ ...launch, cache: false }, 2).ok).toBe(false);
    expect(evaluate({ ...launch, days: 1 }, 2).ok).toBe(false);
    expect(evaluate({ ...launch, fee: 1 }, 2).ok).toBe(false);
  });
  it("supports a second complete design and prevents repeat invoices", () => {
    const p: Plan = { ...starter(0), steps: ["hold", "write"], days: 8 };
    const s = deliver(blankSave(), 0, p);
    expect(s.portfolio).toHaveLength(1);
    expect(deliver(s, 0, p)).toEqual(s);
    expect(deliver(blankSave(), 2, launch).portfolio).toHaveLength(0);
    expect(deliver(blankSave(), 0, starter(0)).portfolio).toHaveLength(0);
  });
  it("rejects malformed shared designs", () => {
    for (const x of [
      null,
      {},
      { ...launch, apps: 100 },
      { ...launch, steps: ["wrong"] },
      { ...launch, steps: ["write", "write"] },
    ])
      expect(decodePlan(x, 2)).toBeNull();
  });
});
