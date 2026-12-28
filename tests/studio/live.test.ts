import { it, expect } from "vitest";
import { evaluate, starter } from "@/studio/workshop";
it("records both reads before two A12 tickets", () => {
  const frames = evaluate(starter(0), 0).checks[0].frames;
  expect(frames[1].claims).toEqual([]);
  expect(frames[2].claims).toEqual([]);
  expect(frames[4].claims).toHaveLength(2);
  expect(frames[4].fault).toBe(true);
});
it("shows the hold and prevents a second sale", () => {
  const frames = evaluate({ ...starter(0), steps: ["hold", "write"] }, 0)
    .checks[0].frames;
  expect(frames[1].holds.A12).toBe("Asha");
  expect(frames[2].outcome).toBe("stopped");
  expect(frames[3].holds).toEqual({});
  expect(frames[3].claims).toHaveLength(1);
});
it("distinguishes the retry from the initial request", () => {
  const frames = evaluate({ ...starter(2), steps: ["receipt", "atomic"] }, 2)
    .checks[3].frames;
  expect(frames.find((f) => f.outcome === "receipt")?.lane).toBe(1);
});
