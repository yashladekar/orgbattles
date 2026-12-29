import { expect, it } from "vitest";
import { initial, measure } from "../../src/app/hq/operations";
it("requires both free space and sustainable log growth", () => {
  expect(measure(0, { ...initial, archived: true }).ok).toBe(false);
  expect(measure(0, { ...initial, rotate: true }).ok).toBe(false);
  const fixed = measure(0, { ...initial, archived: true, rotate: true });
  expect(fixed.ok).toBe(true);
  expect(fixed.readings[6].b).toBe(28);
});
it("checks both queues, including starvation", () => {
  expect(
    [0, 1, 2, 3, 4, 5].filter(
      (workers) => measure(1, { ...initial, workers }).ok,
    ),
  ).toEqual([3]);
});
it("accepts multiple balanced rollbacks, but rejects draining alone", () => {
  expect(measure(2, { ...initial, share: 0 }).ok).toBe(false);
  for (const share of [0, 30, 40, 50, 60, 70, 100]) {
    expect(measure(2, { ...initial, rollback: true, share }).ok).toBe(
      share >= 40 && share <= 60,
    );
  }
});
