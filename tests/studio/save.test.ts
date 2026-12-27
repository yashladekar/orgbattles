import { it, expect } from "vitest";
import { blankSave, starter, deliver, evaluate } from "@/studio/workshop";
import { restore } from "@/studio/save";
it("replays a whole career and restores signed designs", () => {
  let b = blankSave();
  const steps = ["atomic", "receipt", "release", "verify"] as const;
  const plan = { ...starter(0), steps: [steps[0]] };
  b = deliver(b, 0, plan);
  expect(b.drafts[1].steps).toEqual(["atomic"]);
  b = deliver(b, 1, {
    ...b.drafts[1],
    apps: 2,
    cache: true,
    hire: "ops",
    queue: 4,
    steps: ["receipt", "release", "atomic"],
  });
  b = deliver(b, 2, {
    ...b.drafts[2],
    apps: 3,
    steps: ["verify", "receipt", "release", "atomic"],
  });
  expect(b.portfolio).toHaveLength(3);
  expect(restore(JSON.stringify(b))).toEqual(b);
  expect(evaluate(plan, 0)).toEqual(
    evaluate(restore(JSON.stringify(b)).portfolio[0].plan, 0),
  );
});
it("handles missing or broken local drafts", () => {
  expect(restore("{")).toEqual(blankSave());
  expect(
    restore(JSON.stringify({ ...blankSave(), drafts: [{ apps: 0 }] })),
  ).toEqual(blankSave());
});
